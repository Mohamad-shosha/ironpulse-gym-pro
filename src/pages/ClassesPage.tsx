import React, { useEffect, useState } from 'react';
import { Plus, CalendarDays, Users, CheckCircle2, UserPlus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader, StatusBadge } from '../components/UI';

export const ClassesPage: React.FC = () => {
  const { t, lang, currencyLabel, toast } = useApp();
  const [classes, setClasses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [addClassOpen, setAddClassOpen] = useState(false);
  const [enrollClass, setEnrollClass] = useState<any>(null);

  const [classForm, setClassForm] = useState({
    name: '',
    coach_id: '',
    schedule_days: 'السبت، الإثنين، الأربعاء',
    schedule_time: '20:00',
    capacity: 20,
    sessions_count: 12,
    price: 800,
    color: '#06B6D4',
  });

  const [enrollForm, setEnrollForm] = useState({ member_id: '', member_name: '', paid_amount: '', payment_method: 'cash' });

  const load = async () => {
    const [cData, sData, mData] = await Promise.all([api.get('/api/classes'), api.get('/api/staff'), api.get('/api/members')]);
    setClasses(cData.classes || []);
    setEnrollments(cData.enrollments || []);
    setCoaches((sData.staff || []).filter((x: any) => x.is_coach));
    setMembers(mData || []);
  };

  useEffect(() => { load(); }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/api/classes', { ...classForm, coach_id: classForm.coach_id ? Number(classForm.coach_id) : null });
    toast(lang === 'ar' ? 'تم إنشاء الكلاس بنجاح' : 'Class created', 'success');
    setAddClassOpen(false);
    setClassForm({ ...classForm, name: '' });
    load();
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollClass) return;
    await api.post(`/api/classes/${enrollClass.id}/enroll`, {
      ...enrollForm,
      member_id: enrollForm.member_id ? Number(enrollForm.member_id) : null,
    });
    toast(lang === 'ar' ? 'تم تسجيل المشترك في الكلاس!' : 'Enrolled in class!', 'success');
    setEnrollClass(null);
    load();
  };

  const handleAttend = async (id: number) => {
    try {
      await api.post(`/api/classes/enrollments/${id}/attend`);
      toast(lang === 'ar' ? 'تم تسجيل حضور الحصة وخصمها من الرصيد' : 'Class session checked in!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_classes')}
        subtitle={lang === 'ar' ? 'جداول الكلاسات الجماعية (Zumba, CrossFit, Boxing) وحضور الحصص' : 'Manage group fitness classes, weekly timetable, and session attendance'}
        actions={
          <button
            onClick={() => setAddClassOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة كلاس جديد' : 'Add Class'}</span>
          </button>
        }
      />

      {/* Class Schedule Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {classes.map((c) => (
          <div key={c.id} className="glass-card rounded-2xl p-5 border-t-4 flex flex-col justify-between" style={{ borderTopColor: c.color || '#06B6D4' }}>
            <div>
              <div className="flex justify-between items-start gap-2">
                <h3 className="font-extrabold text-base">{c.name}</h3>
                <button
                  onClick={async () => { if (confirm('Delete class?')) { await api.del(`/api/classes/${c.id}`); load(); } }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1">{c.coach_name || '—'}</p>
              <div className="mt-4 space-y-2 text-xs text-slate-300">
                <div className="flex items-center gap-2"><CalendarDays className="w-3.5 h-3.5 text-cyan-400" /> {c.schedule_days} • {c.schedule_time}</div>
                <div className="flex items-center gap-2"><Users className="w-3.5 h-3.5 text-emerald-400" /> {c.enrolled_count} / {c.capacity} {lang === 'ar' ? 'مشترك' : 'enrolled'}</div>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-lg font-black font-mono-num text-emerald-400">{c.price} {currencyLabel}</span>
                <span className="text-[11px] text-slate-400 block">{c.sessions_count} {lang === 'ar' ? 'حصة' : 'sessions'}</span>
              </div>
              <button
                onClick={() => {
                  setEnrollClass(c);
                  setEnrollForm({ member_id: '', member_name: '', paid_amount: String(c.price), payment_method: 'cash' });
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-emerald-500 hover:text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'تسجيل' : 'Enroll'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Active Enrollments Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 font-bold">
          {lang === 'ar' ? 'المشتركون في الكلاسات وحضور الحصص' : 'Class Enrollments & Attendance'}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs bg-white/[0.02]">
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'العضو' : 'Member'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الكلاس' : 'Class'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الحصص المستخدمة' : 'Progress'}</th>
                <th className="py-3 px-4 text-start">{t('status')}</th>
                <th className="py-3 px-4 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {enrollments.map((e) => (
                <tr key={e.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-bold">{e.member_name} <span className="text-xs text-slate-400 font-mono-num">{e.member_code ? `#${e.member_code}` : ''}</span></td>
                  <td className="py-3 px-4 text-cyan-400 font-semibold">{e.class_name}</td>
                  <td className="py-3 px-4 font-mono-num font-bold">
                    {e.sessions_used} / {e.sessions_total}
                  </td>
                  <td className="py-3 px-4"><StatusBadge status={e.status} /></td>
                  <td className="py-3 px-4 text-end">
                    <button
                      disabled={e.sessions_used >= e.sessions_total}
                      onClick={() => handleAttend(e.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'حضور حصة (-1)' : 'Check-In (-1)'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Class Modal */}
      <Modal open={addClassOpen} onClose={() => setAddClassOpen(false)} title={lang === 'ar' ? 'إنشاء كلاس جديد' : 'New Group Class'}>
        <form onSubmit={handleCreateClass} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'اسم الكلاس *' : 'Class Name *'}</label>
            <input className="pro-input" required value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الكابتن' : 'Coach'}</label>
            <select className="pro-input" value={classForm.coach_id} onChange={(e) => setClassForm({ ...classForm, coach_id: e.target.value })}>
              <option value="">—</option>
              {coaches.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الأيام' : 'Schedule Days'}</label>
            <input className="pro-input" value={classForm.schedule_days} onChange={(e) => setClassForm({ ...classForm, schedule_days: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الموعد' : 'Time'}</label>
            <input className="pro-input" value={classForm.schedule_time} onChange={(e) => setClassForm({ ...classForm, schedule_time: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'عدد الحصص' : 'Sessions'}</label>
            <input type="number" className="pro-input font-mono-num" value={classForm.sessions_count} onChange={(e) => setClassForm({ ...classForm, sessions_count: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'السعر' : 'Price'}</label>
            <input type="number" className="pro-input font-mono-num" value={classForm.price} onChange={(e) => setClassForm({ ...classForm, price: Number(e.target.value) })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setAddClassOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>

      {/* Enroll Modal */}
      <Modal open={Boolean(enrollClass)} onClose={() => setEnrollClass(null)} title={`${lang === 'ar' ? 'تسجيل في' : 'Enroll in'} ${enrollClass?.name || ''}`}>
        <form onSubmit={handleEnroll} className="space-y-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'اختر عضو حالي (أو اكتب اسم ضيف بالأسفل)' : 'Select Existing Member'}</label>
            <select
              className="pro-input"
              value={enrollForm.member_id}
              onChange={(e) => {
                const m = members.find((x) => String(x.id) === e.target.value);
                setEnrollForm({ ...enrollForm, member_id: e.target.value, member_name: m ? m.full_name : '' });
              }}
            >
              <option value="">— {lang === 'ar' ? 'ضيف خارجي' : 'External Guest'} —</option>
              {members.map((m) => <option key={m.id} value={m.id}>#{m.member_code} — {m.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الاسم *' : 'Name *'}</label>
            <input className="pro-input" required value={enrollForm.member_name} onChange={(e) => setEnrollForm({ ...enrollForm, member_name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pro-label">{lang === 'ar' ? 'المبلغ المدفوع' : 'Paid Amount'}</label>
              <input type="number" className="pro-input font-mono-num" value={enrollForm.paid_amount} onChange={(e) => setEnrollForm({ ...enrollForm, paid_amount: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'طريقة الدفع' : 'Method'}</label>
              <select className="pro-input" value={enrollForm.payment_method} onChange={(e) => setEnrollForm({ ...enrollForm, payment_method: e.target.value })}>
                <option value="cash">{t('cash')}</option>
                <option value="visa">{t('visa')}</option>
                <option value="instapay">{t('instapay')}</option>
                <option value="vodafone_cash">{t('vodafone_cash')}</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setEnrollClass(null)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
