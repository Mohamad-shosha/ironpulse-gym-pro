import React, { useEffect, useState } from 'react';
import { Dumbbell, Plus, CheckCircle2, Trophy, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader, StatusBadge } from '../components/UI';

export const PersonalTrainingPage: React.FC = () => {
  const { t, lang, currencyLabel, toast } = useApp();
  const [packages, setPackages] = useState<any[]>([]);
  const [coachSummary, setCoachSummary] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    member_id: '',
    coach_id: '',
    sessions_total: 12,
    total_fee: 3000,
    paid_amount: '3000',
    payment_method: 'cash',
    notes: '',
  });

  const load = async () => {
    const [ptData, mData] = await Promise.all([api.get('/api/pt'), api.get('/api/members')]);
    setPackages(ptData.packages || []);
    setCoachSummary(ptData.coachSummary || []);
    setMembers(mData || []);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/pt', {
        ...form,
        member_id: Number(form.member_id),
        coach_id: Number(form.coach_id),
      });
      toast(lang === 'ar' ? 'تم تسجيل باقة التدريب الشخصي وحساب عمولة الكابتن!' : 'PT package created!', 'success');
      setOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSession = async (id: number) => {
    try {
      await api.post(`/api/pt/${id}/session`);
      toast(lang === 'ar' ? 'تم تسجيل حصة PT وخصمها من الباقة' : 'PT session completed!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_pt')}
        subtitle={lang === 'ar' ? 'متابعة باقات التدريب الشخصي، الحصص المتبقية، وعمولات الكباتن التلقائية' : 'Personal Training packages, session tracking & automatic coach commission payroll'}
        actions={
          <button
            onClick={() => setOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'باقة PT جديدة' : 'New PT Package'}</span>
          </button>
        }
      />

      {/* Coach Commission Leaderboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {coachSummary.map((c) => (
          <div key={c.id} className="glass-card rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h3 className="font-extrabold">{c.full_name}</h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {c.packages_count} {lang === 'ar' ? 'باقة' : 'packages'} • {c.sessions_delivered} {lang === 'ar' ? 'حصة منفذة' : 'sessions'} • {c.pt_commission_pct}% {lang === 'ar' ? 'عمولة' : 'rate'}
              </p>
            </div>
            <div className="text-end">
              <p className="text-[11px] text-slate-400">{lang === 'ar' ? 'عمولة الكابتن' : 'Commission'}</p>
              <p className="text-lg font-black font-mono-num text-emerald-400">
                {Number(c.total_commission).toLocaleString()} {currencyLabel}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* PT Packages Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 font-bold flex items-center gap-2">
          <Dumbbell className="w-5 h-5 text-emerald-400" />
          <span>{lang === 'ar' ? 'باقات التدريب الشخصي النشطة' : 'PT Packages'} ({packages.length})</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs bg-white/[0.02]">
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'العضو' : 'Member'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الكابتن' : 'Coach'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'التقدم' : 'Sessions'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'القيمة / العمولة' : 'Fee / Commission'}</th>
                <th className="py-3 px-4 text-start">{t('status')}</th>
                <th className="py-3 px-4 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {packages.map((p) => {
                const pct = Math.min(100, Math.round((p.sessions_used / Math.max(1, p.sessions_total)) * 100));
                return (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td className="py-3.5 px-4">
                      <div className="font-bold">{p.member_name}</div>
                      <div className="text-xs text-slate-400 font-mono-num">#{p.member_code}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-amber-400">{p.coach_name}</td>
                    <td className="py-3.5 px-4 min-w-[160px]">
                      <div className="flex justify-between text-xs font-mono-num mb-1">
                        <span>{p.sessions_used} / {p.sessions_total}</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs">
                      <div className="font-bold">{p.total_fee} {currencyLabel}</div>
                      <div className="text-emerald-400">{lang === 'ar' ? 'عمولة:' : 'Comm:'} {p.coach_commission}</div>
                    </td>
                    <td className="py-3.5 px-4"><StatusBadge status={p.status} /></td>
                    <td className="py-3.5 px-4 text-end">
                      <div className="flex justify-end gap-1.5">
                        <button
                          disabled={p.sessions_used >= p.sessions_total}
                          onClick={() => handleSession(p.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold text-xs inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'تنفيذ حصة' : 'Log Session'}</span>
                        </button>
                        <button
                          onClick={async () => { if (confirm('Delete PT package?')) { await api.del(`/api/pt/${p.id}`); load(); } }}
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

      <Modal open={open} onClose={() => setOpen(false)} title={lang === 'ar' ? 'تسجيل باقة تدريب شخصي PT' : 'Assign PT Package'}>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'العضو *' : 'Member *'}</label>
            <select className="pro-input" required value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>
              <option value="">—</option>
              {members.map((m) => <option key={m.id} value={m.id}>#{m.member_code} — {m.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الكابتن *' : 'Coach *'}</label>
            <select className="pro-input" required value={form.coach_id} onChange={(e) => setForm({ ...form, coach_id: e.target.value })}>
              <option value="">—</option>
              {coachSummary.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.pt_commission_pct}%)</option>)}
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'عدد الحصص' : 'Sessions'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.sessions_total} onChange={(e) => setForm({ ...form, sessions_total: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'إجمالي السعر' : 'Total Fee'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.total_fee} onChange={(e) => setForm({ ...form, total_fee: Number(e.target.value), paid_amount: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'المدفوع الآن' : 'Paid Now'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.paid_amount} onChange={(e) => setForm({ ...form, paid_amount: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'طريقة الدفع' : 'Payment Method'}</label>
            <select className="pro-input" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
              <option value="cash">{t('cash')}</option>
              <option value="visa">{t('visa')}</option>
              <option value="instapay">{t('instapay')}</option>
              <option value="vodafone_cash">{t('vodafone_cash')}</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="pro-label">{lang === 'ar' ? 'ملاحظات الهدف' : 'Notes'}</label>
            <input className="pro-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
