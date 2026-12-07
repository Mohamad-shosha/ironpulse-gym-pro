import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, Gift, Activity, Flame, Snowflake, Clock } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader } from '../components/UI';

const emptyPlan = {
  name: '',
  name_en: '',
  category: 'Gym',
  duration_days: 30,
  sessions_limit: 0,
  price: 750,
  invitations_count: 2,
  inbody_count: 1,
  steam_count: 2,
  freeze_days_allowed: 7,
  color: '#10B981',
};

export const PlansPage: React.FC = () => {
  const { t, lang, currencyLabel, toast } = useApp();
  const [plans, setPlans] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyPlan);

  const load = () => api.get('/api/plans').then(setPlans);
  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/api/plans/${editingId}`, form);
        toast(lang === 'ar' ? 'تم تحديث الباقة' : 'Plan updated', 'success');
      } else {
        await api.post('/api/plans', form);
        toast(lang === 'ar' ? 'تم إضافة الباقة الجديدة' : 'Plan created', 'success');
      }
      setOpen(false);
      setEditingId(null);
      setForm(emptyPlan);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(lang === 'ar' ? 'حذف هذه الباقة؟' : 'Delete this plan?')) return;
    await api.del(`/api/plans/${id}`);
    toast(lang === 'ar' ? 'تم حذف الباقة' : 'Plan deleted', 'info');
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_plans')}
        subtitle={lang === 'ar' ? 'تحكم كامل في باقات الاشتراك، الأسعار، الدعوات، جلسات InBody والـ Steam' : 'Configure membership tiers, pricing, durations, and VIP perks'}
        actions={
          <button
            onClick={() => { setEditingId(null); setForm(emptyPlan); setOpen(true); }}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة باقة جديدة' : 'New Plan'}</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {plans.map((p) => (
          <div key={p.id} className="glass-card rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between group hover:-translate-y-1 transition">
            <div className="absolute top-0 inset-x-0 h-1.5" style={{ backgroundColor: p.color || '#10B981' }} />
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-white/[0.06] text-slate-300">
                    {p.category}
                  </span>
                  <h3 className="text-lg font-extrabold mt-2">{lang === 'ar' ? p.name : p.name_en || p.name}</h3>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => { setEditingId(p.id); setForm(p); setOpen(true); }}
                    className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-2 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-4xl font-black font-mono-num" style={{ color: p.color || '#10B981' }}>
                  {Number(p.price).toLocaleString()}
                </span>
                <span className="text-sm font-bold text-slate-400">{currencyLabel}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-white/[0.03] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <span>{p.duration_days} {lang === 'ar' ? 'يوم' : 'Days'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03] flex items-center gap-2">
                  <Snowflake className="w-4 h-4 text-cyan-400" />
                  <span>{p.freeze_days_allowed} {lang === 'ar' ? 'أيام تجميد' : 'Freeze days'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03] flex items-center gap-2">
                  <Gift className="w-4 h-4 text-amber-400" />
                  <span>{p.invitations_count} {lang === 'ar' ? 'دعوات' : 'Invites'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-violet-400" />
                  <span>{p.inbody_count} InBody</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03] flex items-center gap-2 col-span-2">
                  <Flame className="w-4 h-4 text-rose-400" />
                  <span>
                    {p.steam_count} Steam/Spa • {p.sessions_limit > 0 ? `${p.sessions_limit} ${lang === 'ar' ? 'تمرينة' : 'sessions'}` : (lang === 'ar' ? 'تمرينات غير محدودة' : 'Unlimited visits')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editingId ? (lang === 'ar' ? 'تعديل الباقة' : 'Edit Plan') : (lang === 'ar' ? 'إضافة باقة جديدة' : 'Create New Plan')}>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'اسم الباقة (عربي) *' : 'Plan Name (AR) *'}</label>
            <input className="pro-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'اسم الباقة (إنجليزي)' : 'Plan Name (EN)'}</label>
            <input className="pro-input" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'القسم' : 'Category'}</label>
            <select className="pro-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="Gym">Gym</option>
              <option value="VIP">VIP</option>
              <option value="Ladies">Ladies</option>
              <option value="Flex">Flex Sessions</option>
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'السعر' : 'Price'}</label>
            <input type="number" className="pro-input font-mono-num" required value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'المدة بالأيام' : 'Duration (Days)'}</label>
            <input type="number" className="pro-input font-mono-num" required value={form.duration_days} onChange={(e) => setForm({ ...form, duration_days: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'عدد التمرينات (0 = مفتوح)' : 'Max Sessions (0 = Unlimited)'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.sessions_limit} onChange={(e) => setForm({ ...form, sessions_limit: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'عدد الدعوات المجانية' : 'Free Invitations'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.invitations_count} onChange={(e) => setForm({ ...form, invitations_count: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'عدد جلسات InBody' : 'InBody Sessions'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.inbody_count} onChange={(e) => setForm({ ...form, inbody_count: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'عدد جلسات Steam / Spa' : 'Steam / Spa Sessions'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.steam_count} onChange={(e) => setForm({ ...form, steam_count: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'أيام التجميد المسموحة' : 'Allowed Freeze Days'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.freeze_days_allowed} onChange={(e) => setForm({ ...form, freeze_days_allowed: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'لون الباقة' : 'Accent Color'}</label>
            <input type="color" className="h-10 w-full rounded-xl cursor-pointer bg-transparent" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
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
