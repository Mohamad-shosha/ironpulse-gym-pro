import React, { useEffect, useState } from 'react';
import { Wrench, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader, StatusBadge } from '../components/UI';

export const EquipmentPage: React.FC = () => {
  const { t, lang, currencyLabel, toast } = useApp();
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Strength',
    quantity: 1,
    unit_value: 25000,
    condition: 'excellent',
    last_service_date: new Date().toISOString().slice(0, 10),
    next_service_date: '',
    notes: '',
  });

  const load = () => api.get('/api/equipment').then(setItems);
  useEffect(() => { load(); }, []);

  const totalAssets = items.reduce((s, i) => s + (i.quantity || 1) * (i.unit_value || 0), 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/api/equipment', form);
    toast(lang === 'ar' ? 'تم تسجيل الجهاز في الأصول' : 'Equipment added', 'success');
    setOpen(false);
    setForm({ ...form, name: '', notes: '' });
    load();
  };

  const markServiced = async (eq: any) => {
    const today = new Date().toISOString().slice(0, 10);
    const next = new Date();
    next.setDate(next.getDate() + 90);
    await api.put(`/api/equipment/${eq.id}`, {
      condition: 'excellent',
      last_service_date: today,
      next_service_date: next.toISOString().slice(0, 10),
    });
    toast(lang === 'ar' ? 'تم تحديث حالة الصيانة لممتاز!' : 'Marked as serviced!', 'success');
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_equipment')}
        subtitle={`${lang === 'ar' ? 'إجمالي قيمة أصول الأجهزة:' : 'Total Equipment Asset Value:'} ${totalAssets.toLocaleString()} ${currencyLabel}`}
        actions={
          <button
            onClick={() => setOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة جهاز' : 'Add Machine'}</span>
          </button>
        }
      />

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs bg-white/[0.02]">
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'الجهاز' : 'Equipment'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'القسم' : 'Category'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'العدد' : 'Qty'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'القيمة' : 'Value'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'الصيانة القادمة' : 'Next Service'}</th>
                <th className="py-3.5 px-4 text-start">{t('status')}</th>
                <th className="py-3.5 px-4 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {items.map((eq) => (
                <tr key={eq.id} className="hover:bg-white/[0.03]">
                  <td className="py-3.5 px-4">
                    <div className="font-bold flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{eq.name}</span>
                    </div>
                    {eq.notes && <div className="text-xs text-slate-400 mt-0.5">{eq.notes}</div>}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-300">{eq.category}</td>
                  <td className="py-3.5 px-4 font-mono-num font-bold">{eq.quantity}</td>
                  <td className="py-3.5 px-4 font-mono-num">{(eq.quantity * eq.unit_value).toLocaleString()} {currencyLabel}</td>
                  <td className="py-3.5 px-4 font-mono-num text-xs text-slate-400">{eq.next_service_date || '—'}</td>
                  <td className="py-3.5 px-4"><StatusBadge status={eq.condition} /></td>
                  <td className="py-3.5 px-4 text-end">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => markServiced(eq)}
                        title="Mark Serviced"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تمت الصيانة' : 'Serviced'}</span>
                      </button>
                      <button
                        onClick={async () => { if (confirm('Delete?')) { await api.del(`/api/equipment/${eq.id}`); load(); } }}
                        className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={lang === 'ar' ? 'إضافة جهاز جديد' : 'Add Gym Equipment'}>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="pro-label">{lang === 'ar' ? 'اسم الجهاز *' : 'Equipment Name *'}</label>
            <input className="pro-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'القسم' : 'Category'}</label>
            <select className="pro-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="Cardio">Cardio</option>
              <option value="Strength">Strength</option>
              <option value="Free Weights">Free Weights</option>
              <option value="Diagnostics">Diagnostics (InBody)</option>
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الحالة' : 'Condition'}</label>
            <select className="pro-input" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
              <option value="excellent">{lang === 'ar' ? 'ممتاز' : 'Excellent'}</option>
              <option value="good">{lang === 'ar' ? 'جيد' : 'Good'}</option>
              <option value="needs_service">{lang === 'ar' ? 'يحتاج صيانة' : 'Needs Service'}</option>
              <option value="out_of_order">{lang === 'ar' ? 'خارج الخدمة' : 'Out of Order'}</option>
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'العدد' : 'Quantity'}</label>
            <input type="number" min={1} className="pro-input font-mono-num" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'سعر الجهاز الواحد' : 'Unit Value'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.unit_value} onChange={(e) => setForm({ ...form, unit_value: Number(e.target.value) })} />
          </div>
          <div className="sm:col-span-2">
            <label className="pro-label">{lang === 'ar' ? 'ملاحظات الصيانة' : 'Maintenance Notes'}</label>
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
