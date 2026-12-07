import React, { useEffect, useState } from 'react';
import { UserCheck, Plus, Clock, Banknote, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader } from '../components/UI';

export const StaffPayrollPage: React.FC = () => {
  const { t, lang, currencyLabel, toast } = useApp();
  const [staff, setStaff] = useState<any[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<any[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [txTarget, setTxTarget] = useState<any>(null);

  const [form, setForm] = useState({
    full_name: '',
    role_title: 'Coach',
    is_coach: true,
    phone: '',
    base_salary: 6000,
    pt_commission_pct: 40,
    sales_target: 15000,
    shift_hours: 8,
  });

  const [txForm, setTxForm] = useState({ tx_type: 'advance', amount: '', note: '', payment_method: 'cash' });

  const load = async () => {
    const data = await api.get('/api/staff');
    setStaff(data.staff || []);
    setTodayAttendance(data.todayAttendance || []);
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/api/staff', form);
    toast(lang === 'ar' ? 'تم إضافة الموظف بنجاح' : 'Staff member added', 'success');
    setAddOpen(false);
    setForm({ ...form, full_name: '', phone: '' });
    load();
  };

  const handleTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txTarget) return;
    await api.post(`/api/staff/${txTarget.id}/transaction`, txForm);
    toast(lang === 'ar' ? 'تم تسجيل الحركة المالية للموظف!' : 'Payroll transaction recorded!', 'success');
    setTxTarget(null);
    setTxForm({ tx_type: 'advance', amount: '', note: '', payment_method: 'cash' });
    load();
  };

  const handleToggleAttendance = async (id: number) => {
    const res = await api.post(`/api/staff/${id}/attendance`);
    toast(
      res.action === 'check_in'
        ? (lang === 'ar' ? 'تم تسجيل حضور الموظف' : 'Checked in')
        : (lang === 'ar' ? `تم تسجيل الانصراف (${res.hours} ساعة)` : `Checked out (${res.hours}h)`),
      'success'
    );
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_staff')}
        subtitle={lang === 'ar' ? 'إدارة الكباتن والموظفين، الحضور والانصراف، السلف، العمولات وحساب صافي الراتب' : 'Staff & Coaches roster, attendance clock-in/out, advances, PT commissions & payroll'}
        actions={
          <button
            onClick={() => setAddOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة كابتن / موظف' : 'Add Staff'}</span>
          </button>
        }
      />

      {/* Staff Payroll Cards */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 font-bold flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-emerald-400" />
          <span>{lang === 'ar' ? 'كشف الفريق والرواتب الشهري' : 'Team Roster & Monthly Payroll'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs bg-white/[0.02]">
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الكود' : 'Barcode'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الاسم والوظيفة' : 'Name & Role'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الأساسي' : 'Base Salary'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'عمولات PT / مكافآت' : 'PT Comm / Bonus'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'سلف / خصومات' : 'Advances / Ded.'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'صافي المستحق' : 'Net Payable'}</th>
                <th className="py-3 px-4 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {staff.map((s) => {
                const net = (s.base_salary || 0) + (s.pt_commission_total || 0) + (s.month_bonuses || 0) - (s.month_advances || 0) - (s.month_deductions || 0);
                return (
                  <tr key={s.id} className="hover:bg-white/[0.03]">
                    <td className="py-3.5 px-4 font-mono-num text-xs text-cyan-400 font-bold">{s.barcode}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold">{s.full_name}</div>
                      <div className="text-xs text-slate-400">{s.role_title} • {s.phone}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num">{Number(s.base_salary).toLocaleString()} {currencyLabel}</td>
                    <td className="py-3.5 px-4 font-mono-num text-emerald-400">
                      +{(Number(s.pt_commission_total || 0) + Number(s.month_bonuses || 0)).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-rose-400">
                      -{(Number(s.month_advances || 0) + Number(s.month_deductions || 0)).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num font-black text-base text-white">
                      {net.toLocaleString()} {currencyLabel}
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleAttendance(s.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'حضور/انصراف' : 'Clock'}</span>
                        </button>
                        <button
                          onClick={() => setTxTarget(s)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'سلفة / راتب' : 'Pay / Adv'}</span>
                        </button>
                        <button
                          onClick={async () => { if (confirm('Remove staff?')) { await api.del(`/api/staff/${s.id}`); load(); } }}
                          className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Today's Staff Attendance */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="font-bold text-sm mb-3">{lang === 'ar' ? 'سجل حضور الفريق اليوم' : "Today's Staff Attendance"}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {todayAttendance.map((a) => (
            <div key={a.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex justify-between items-center">
              <div>
                <p className="font-bold text-sm">{a.full_name}</p>
                <p className="text-xs text-slate-400">{a.role_title}</p>
              </div>
              <div className="text-end font-mono-num text-xs">
                <span className="text-emerald-400 block">IN: {a.check_in}</span>
                <span className="text-slate-400 block">OUT: {a.check_out || '—'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Staff Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={lang === 'ar' ? 'إضافة كابتن أو موظف جديد' : 'Add Staff Member'}>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الاسم بالكامل *' : 'Full Name *'}</label>
            <input className="pro-input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'المسمى الوظيفي' : 'Job Title'}</label>
            <input className="pro-input" value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الهاتف' : 'Phone'}</label>
            <input className="pro-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الراتب الأساسي' : 'Base Salary'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.base_salary} onChange={(e) => setForm({ ...form, base_salary: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'نسبة عمولة الـ PT (%)' : 'PT Commission (%)'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.pt_commission_pct} onChange={(e) => setForm({ ...form, pt_commission_pct: Number(e.target.value) })} />
          </div>
          <div className="flex items-center gap-2 pt-6">
            <input type="checkbox" id="iscoach" checked={form.is_coach} onChange={(e) => setForm({ ...form, is_coach: e.target.checked })} className="w-4 h-4 accent-emerald-500" />
            <label htmlFor="iscoach" className="text-sm font-bold">{lang === 'ar' ? 'يعمل كمدرب (Coach)' : 'Is Fitness Coach'}</label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>

      {/* Staff Transaction Modal */}
      <Modal open={Boolean(txTarget)} onClose={() => setTxTarget(null)} title={`${lang === 'ar' ? 'حركة مالية:' : 'Payroll Entry:'} ${txTarget?.full_name || ''}`}>
        <form onSubmit={handleTx} className="space-y-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'نوع الحركة' : 'Type'}</label>
            <select className="pro-input" value={txForm.tx_type} onChange={(e) => setTxForm({ ...txForm, tx_type: e.target.value })}>
              <option value="advance">{lang === 'ar' ? 'سلفة نقدية (تُخصم من الخزينة)' : 'Cash Advance'}</option>
              <option value="salary_payout">{lang === 'ar' ? 'صرف راتب شهري' : 'Salary Payout'}</option>
              <option value="bonus">{lang === 'ar' ? 'مكافأة / حافز' : 'Bonus'}</option>
              <option value="deduction">{lang === 'ar' ? 'خصم إداري' : 'Deduction'}</option>
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'المبلغ *' : 'Amount *'}</label>
            <input type="number" required className="pro-input font-mono-num" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'ملاحظة' : 'Note'}</label>
            <input className="pro-input" value={txForm.note} onChange={(e) => setTxForm({ ...txForm, note: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setTxTarget(null)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
