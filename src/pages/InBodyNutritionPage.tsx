import React, { useEffect, useState } from 'react';
import { Activity, Plus, Printer, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader } from '../components/UI';
import { printNutritionSheet } from '../services/printer';

export const InBodyNutritionPage: React.FC = () => {
  const { t, lang, gymDisplayName, toast } = useApp();
  const [records, setRecords] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    member_id: '',
    weight_kg: 80,
    height_cm: 175,
    body_fat_pct: 18,
    muscle_mass_kg: 38,
    water_pct: 58,
    chest_cm: 100,
    waist_cm: 85,
    arms_cm: 36,
    diet_type: 'تضخيم صافي / Lean Bulk',
    breakfast: '',
    snack_1: '',
    lunch: '',
    pre_workout: '',
    post_workout: '',
    dinner: '',
    forbidden_foods: '',
    notes: '',
  });

  const load = async () => {
    const [recs, mems] = await Promise.all([api.get('/api/inbody'), api.get('/api/members')]);
    setRecords(recs);
    setMembers(mems);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/inbody', { ...form, member_id: Number(form.member_id) });
      toast(lang === 'ar' ? 'تم حفظ قياس InBody والنظام الغذائي!' : 'InBody & Diet plan saved!', 'success');
      setOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_inbody')}
        subtitle={lang === 'ar' ? 'تسجيل قياسات الجسم، نسبة الدهون والعضلات، وبناء أنظمة غذائية قابلة للطباعة' : 'Track body composition metrics, tape measurements & printable meal plans'}
        actions={
          <button
            onClick={() => setOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'قياس ونظام غذائي جديد' : 'New InBody & Diet'}</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {records.map((r) => (
          <div key={r.id} className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-extrabold text-lg">{r.member_name}</h3>
                  <span className="text-xs font-mono-num text-slate-400">#{r.member_code}</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{r.record_date} • {r.diet_type}</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => printNutritionSheet({ gymName: gymDisplayName, record: r })}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t('print')}</span>
                </button>
                <button
                  onClick={async () => { if (confirm('Delete record?')) { await api.del(`/api/inbody/${r.id}`); load(); } }}
                  className="p-2 rounded-xl hover:bg-rose-500/15 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-white/[0.04] text-center">
                <p className="text-[10px] text-slate-400">{lang === 'ar' ? 'الوزن' : 'Weight'}</p>
                <p className="font-mono-num font-black text-base text-white">{r.weight_kg} kg</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] text-center">
                <p className="text-[10px] text-slate-400">{lang === 'ar' ? 'الدهون' : 'Body Fat'}</p>
                <p className="font-mono-num font-black text-base text-amber-400">{r.body_fat_pct}%</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] text-center">
                <p className="text-[10px] text-slate-400">{lang === 'ar' ? 'العضلات' : 'Muscle'}</p>
                <p className="font-mono-num font-black text-base text-emerald-400">{r.muscle_mass_kg} kg</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] text-center">
                <p className="text-[10px] text-slate-400">BMI</p>
                <p className="font-mono-num font-black text-base text-cyan-400">{r.bmi}</p>
              </div>
            </div>

            {(r.breakfast || r.lunch || r.dinner) && (
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1.5 text-xs">
                {r.breakfast && <div><span className="text-emerald-400 font-bold">{lang === 'ar' ? 'الإفطار:' : 'Breakfast:'}</span> {r.breakfast}</div>}
                {r.lunch && <div><span className="text-emerald-400 font-bold">{lang === 'ar' ? 'الغداء:' : 'Lunch:'}</span> {r.lunch}</div>}
                {r.pre_workout && <div><span className="text-amber-400 font-bold">{lang === 'ar' ? 'قبل التمرين:' : 'Pre-Workout:'}</span> {r.pre_workout}</div>}
                {r.post_workout && <div><span className="text-cyan-400 font-bold">{lang === 'ar' ? 'بعد التمرين:' : 'Post-Workout:'}</span> {r.post_workout}</div>}
                {r.dinner && <div><span className="text-emerald-400 font-bold">{lang === 'ar' ? 'العشاء:' : 'Dinner:'}</span> {r.dinner}</div>}
                {r.notes && <div className="pt-1.5 text-slate-400 italic">{r.notes}</div>}
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={lang === 'ar' ? 'تسجيل قياس InBody وبرنامج غذائي' : 'New InBody & Nutrition Plan'} maxWidth="max-w-3xl">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label className="pro-label">{lang === 'ar' ? 'العضو *' : 'Member *'}</label>
            <select className="pro-input" required value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>
              <option value="">—</option>
              {members.map((m) => <option key={m.id} value={m.id}>#{m.member_code} — {m.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'نوع النظام' : 'Diet Goal'}</label>
            <input className="pro-input" value={form.diet_type} onChange={(e) => setForm({ ...form, diet_type: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الوزن (kg)' : 'Weight (kg)'}</label>
            <input type="number" step="0.1" className="pro-input font-mono-num" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الطول (cm)' : 'Height (cm)'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'نسبة الدهون (%)' : 'Body Fat (%)'}</label>
            <input type="number" step="0.1" className="pro-input font-mono-num" value={form.body_fat_pct} onChange={(e) => setForm({ ...form, body_fat_pct: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الكتلة العضلية (kg)' : 'Muscle Mass (kg)'}</label>
            <input type="number" step="0.1" className="pro-input font-mono-num" value={form.muscle_mass_kg} onChange={(e) => setForm({ ...form, muscle_mass_kg: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'محيط الصدر (cm)' : 'Chest (cm)'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.chest_cm} onChange={(e) => setForm({ ...form, chest_cm: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'محيط الوسط (cm)' : 'Waist (cm)'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.waist_cm} onChange={(e) => setForm({ ...form, waist_cm: Number(e.target.value) })} />
          </div>

          <div className="sm:col-span-3 pt-2 border-t border-white/10 text-xs font-bold text-emerald-400">
            {lang === 'ar' ? 'تفاصيل النظام الغذائي (اختياري للطباعة)' : 'Meal Plan Details (Optional)'}
          </div>
          <div className="sm:col-span-3">
            <label className="pro-label">{lang === 'ar' ? 'الإفطار' : 'Breakfast'}</label>
            <input className="pro-input" value={form.breakfast} onChange={(e) => setForm({ ...form, breakfast: e.target.value })} />
          </div>
          <div className="sm:col-span-3">
            <label className="pro-label">{lang === 'ar' ? 'الغداء' : 'Lunch'}</label>
            <input className="pro-input" value={form.lunch} onChange={(e) => setForm({ ...form, lunch: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'قبل التمرين' : 'Pre-Workout'}</label>
            <input className="pro-input" value={form.pre_workout} onChange={(e) => setForm({ ...form, pre_workout: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'بعد التمرين' : 'Post-Workout'}</label>
            <input className="pro-input" value={form.post_workout} onChange={(e) => setForm({ ...form, post_workout: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'العشاء' : 'Dinner'}</label>
            <input className="pro-input" value={form.dinner} onChange={(e) => setForm({ ...form, dinner: e.target.value })} />
          </div>
          <div className="sm:col-span-3">
            <label className="pro-label">{lang === 'ar' ? 'ملاحظات الكابتن' : 'Coach Notes'}</label>
            <input className="pro-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="sm:col-span-3 flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
