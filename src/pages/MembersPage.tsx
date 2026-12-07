import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  Search,
  Download,
  RefreshCw,
  Snowflake,
  CreditCard,
  Printer,
  MessageCircle,
  Gift,
  Activity,
  Flame,
  Eye,
  Trash2,
  BadgeCheck,
} from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader, StatusBadge } from '../components/UI';
import { printMemberIdCard, printThermalReceipt } from '../services/printer';

export const MembersPage: React.FC = () => {
  const { t, lang, currencyLabel, settings, gymDisplayName, user, toast } = useApp();
  const [members, setMembers] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [subAction, setSubAction] = useState<'none' | 'renew' | 'freeze' | 'pay' | 'invite'>('none');

  // New Member Form
  const [form, setForm] = useState({
    member_code: '',
    full_name: '',
    phone: '',
    gender: 'male',
    plan_id: '',
    start_date: new Date().toISOString().slice(0, 10),
    discount: 0,
    paid_amount: '',
    payment_method: 'cash',
    coach_id: '',
    fitness_goal: 'Muscle Gain',
    health_notes: '',
    notes: '',
  });

  // Action Forms
  const [renewForm, setRenewForm] = useState({ plan_id: '', discount: 0, paid_amount: '', payment_method: 'cash' });
  const [freezeForm, setFreezeForm] = useState({ days: 7, fee: 0, reason: '' });
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'cash' });
  const [inviteForm, setInviteForm] = useState({ guest_name: '', guest_phone: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [mList, pList, sData] = await Promise.all([
        api.get(`/api/members?status=${statusFilter}&search=${encodeURIComponent(search)}`),
        api.get('/api/plans'),
        api.get('/api/staff'),
      ]);
      setMembers(mList);
      setPlans(pList);
      setCoaches((sData.staff || []).filter((x: any) => x.is_coach));
      if (pList.length > 0 && !form.plan_id) {
        setForm((f) => ({ ...f, plan_id: String(pList[0].id), paid_amount: String(pList[0].price) }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const openProfile = async (id: number) => {
    try {
      const data = await api.get(`/api/members/${id}`);
      setSelectedProfile(data);
      setSubAction('none');
      setProfileOpen(true);
      if (plans.length > 0) {
        setRenewForm({ plan_id: String(plans[0].id), discount: 0, paid_amount: String(plans[0].price), payment_method: 'cash' });
      }
      setPayForm({ amount: String(data.member.balance_due || ''), payment_method: 'cash' });
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.post('/api/members', {
        ...form,
        plan_id: form.plan_id ? Number(form.plan_id) : null,
        coach_id: form.coach_id ? Number(form.coach_id) : null,
      });
      toast(lang === 'ar' ? `تم تسجيل العضو #${created.member_code} بنجاح!` : `Member #${created.member_code} registered!`, 'success');
      setAddOpen(false);
      setForm({ ...form, member_code: '', full_name: '', phone: '', health_notes: '', notes: '' });
      loadData();
      // Offer instant receipt
      printThermalReceipt({
        gymName: gymDisplayName,
        gymPhone: settings.gym_phone,
        gymAddress: settings.gym_address,
        footer: settings.receipt_footer,
        currency: currencyLabel,
        title: lang === 'ar' ? 'إيصال اشتراك جديد' : 'New Membership Receipt',
        receiptNo: `MEM-${created.member_code}`,
        customerName: `${created.full_name} (#${created.member_code})`,
        paymentMethod: form.payment_method,
        handledBy: user?.full_name || 'Admin',
        items: [{ label: created.plan_name, qty: 1, price: created.total_fee }],
        total: created.paid_amount,
        extraNotes: created.balance_due > 0 ? `المتبقي (قسط): ${created.balance_due} ${currencyLabel}` : `صالح حتى: ${created.end_date}`,
      });
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    try {
      const updated = await api.post(`/api/members/${selectedProfile.member.id}/renew`, {
        ...renewForm,
        plan_id: Number(renewForm.plan_id),
      });
      toast(lang === 'ar' ? 'تم تجديد الاشتراك بنجاح!' : 'Membership renewed!', 'success');
      await openProfile(updated.id);
      loadData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleFreeze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    try {
      await api.post(`/api/members/${selectedProfile.member.id}/freeze`, freezeForm);
      toast(lang === 'ar' ? 'تم تجميد الاشتراك وتمديد تاريخ الانتهاء تلقائياً!' : 'Frozen and end date extended!', 'success');
      await openProfile(selectedProfile.member.id);
      loadData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleUnfreeze = async () => {
    if (!selectedProfile) return;
    await api.post(`/api/members/${selectedProfile.member.id}/unfreeze`);
    toast(lang === 'ar' ? 'تم فك التجميد وتنشيط العضوية' : 'Membership unfrozen', 'success');
    await openProfile(selectedProfile.member.id);
    loadData();
  };

  const handlePayBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    try {
      await api.post(`/api/members/${selectedProfile.member.id}/pay-balance`, payForm);
      toast(lang === 'ar' ? 'تم سداد القسط بنجاح!' : 'Balance payment recorded!', 'success');
      await openProfile(selectedProfile.member.id);
      loadData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    try {
      await api.post(`/api/members/${selectedProfile.member.id}/invite`, inviteForm);
      toast(lang === 'ar' ? 'تم تسجيل دعوة الضيف بنجاح!' : 'Guest invitation used!', 'success');
      setInviteForm({ guest_name: '', guest_phone: '' });
      await openProfile(selectedProfile.member.id);
      loadData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleUsePerk = async (perk: 'inbody' | 'steam') => {
    if (!selectedProfile) return;
    try {
      await api.post(`/api/members/${selectedProfile.member.id}/use-perk`, { perk });
      toast(lang === 'ar' ? `تم خصم جلسة ${perk.toUpperCase()} من الرصيد` : `${perk.toUpperCase()} credit used!`, 'success');
      await openProfile(selectedProfile.member.id);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(lang === 'ar' ? 'هل أنت متأكد من حذف هذا العضو نهائياً؟' : 'Delete this member permanently?')) return;
    await api.del(`/api/members/${id}`);
    toast(lang === 'ar' ? 'تم حذف العضو' : 'Member deleted', 'info');
    setProfileOpen(false);
    loadData();
  };

  const openWhatsApp = (m: any) => {
    const clean = (m.phone || '').replace(/\D/g, '').replace(/^0/, '');
    const cc = settings.whatsapp_country_code || '20';
    const msg =
      lang === 'ar'
        ? `أهلاً كابتن ${m.full_name} 💪، تفاصيل عضويتك في ${gymDisplayName}: كود #${m.member_code}، الباقة: ${m.plan_name}، تنتهي يوم ${m.end_date}.`
        : `Hi ${m.full_name}, your ${gymDisplayName} membership (#${m.member_code}, ${m.plan_name}) is valid until ${m.end_date}.`;
    window.open(`https://wa.me/${cc}${clean}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const filterTabs = [
    { id: 'all', label: t('all') },
    { id: 'active', label: t('active') },
    { id: 'expiring', label: t('expiringSoon') },
    { id: 'frozen', label: t('frozen') },
    { id: 'expired', label: t('expired') },
    { id: 'debt', label: t('hasDebt') },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_members')}
        subtitle={lang === 'ar' ? 'إدارة كاملة للاشتراكات، التجديد، التجميد، الأقساط، الدعوات وطباعة الكروت' : 'Complete member CRM, renewals, freezes, installments, perks & barcode ID cards'}
        actions={
          <>
            <a
              href={api.downloadUrl('/api/settings/export/members')}
              className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-bold flex items-center gap-2 transition"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>{t('exportExcel')}</span>
            </a>
            <button
              onClick={() => setAddOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('newMember')}</span>
            </button>
          </>
        }
      />

      {/* Search & Filter Bar */}
      <div className="glass-card rounded-2xl p-4 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="relative flex-1 max-w-md"
        >
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('quickSearch')}
            className="pro-input ps-10"
          />
        </form>
      </div>

      {/* Members Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs uppercase bg-white/[0.02]">
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'الباركود' : 'Code'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'العضو' : 'Member'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'الباقة' : 'Plan'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'تاريخ الانتهاء' : 'Expires'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'المتبقي' : 'Balance'}</th>
                <th className="py-3.5 px-4 text-start">{t('status')}</th>
                <th className="py-3.5 px-4 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.03] transition">
                  <td className="py-3.5 px-4 font-mono-num font-bold text-emerald-400">#{m.member_code}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold">{m.full_name}</div>
                    <div className="text-xs text-slate-400 font-mono-num">{m.phone}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-xs">{m.plan_name}</div>
                    {m.sessions_total > 0 && (
                      <div className="text-[11px] text-cyan-400 font-mono-num">
                        {m.sessions_used}/{m.sessions_total} {lang === 'ar' ? 'تمرينة' : 'sessions'}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-xs">{m.end_date}</td>
                  <td className="py-3.5 px-4 font-mono-num font-bold">
                    {m.balance_due > 0 ? (
                      <span className="text-rose-400">{m.balance_due} {currencyLabel}</span>
                    ) : (
                      <span className="text-emerald-400 text-xs">{lang === 'ar' ? 'خالص' : 'Paid'}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4"><StatusBadge status={m.status} /></td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => openProfile(m.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'ملف العضو' : 'Profile'}</span>
                      </button>
                      <button
                        onClick={() => printMemberIdCard({ gymName: gymDisplayName, gymPhone: settings.gym_phone, member: m })}
                        title={lang === 'ar' ? 'طباعة كارت الباركود' : 'Print Barcode Card'}
                        className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/10 text-slate-300 transition"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      {m.phone && (
                        <button
                          onClick={() => openWhatsApp(m)}
                          title="WhatsApp"
                          className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-400 transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && members.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    {lang === 'ar' ? 'لا يوجد أعضاء مطابقين للبحث' : 'No matching members found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Member Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={lang === 'ar' ? 'تسجيل مشترك جديد' : 'Register New Member'}
        subtitle={lang === 'ar' ? 'سيتم توليد رقم باركود تلقائياً إذا تركت خانة الكود فارغة' : 'Barcode ID auto-generates if left empty'}
      >
        <form onSubmit={handleCreateMember} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الاسم بالكامل *' : 'Full Name *'}</label>
            <input className="pro-input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'رقم الهاتف *' : 'Phone *'}</label>
            <input className="pro-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'كود / باركود الكارت (اختياري)' : 'Barcode / Member Code (Optional)'}</label>
            <input className="pro-input font-mono-num" placeholder="Auto (e.g. 1013)" value={form.member_code} onChange={(e) => setForm({ ...form, member_code: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'النوع' : 'Gender'}</label>
            <select className="pro-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
              <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'باقة الاشتراك' : 'Subscription Plan'}</label>
            <select
              className="pro-input"
              value={form.plan_id}
              onChange={(e) => {
                const p = plans.find((x) => String(x.id) === e.target.value);
                setForm({ ...form, plan_id: e.target.value, paid_amount: p ? String(p.price) : '' });
              }}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.price} {currencyLabel} ({p.duration_days} {lang === 'ar' ? 'يوم' : 'days'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'تاريخ البداية' : 'Start Date'}</label>
            <input type="date" className="pro-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الخصم' : 'Discount'}</label>
            <input type="number" className="pro-input font-mono-num" value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'المبلغ المدفوع الآن' : 'Amount Paid Now'}</label>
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
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الكابتن المسؤول' : 'Assigned Coach'}</label>
            <select className="pro-input" value={form.coach_id} onChange={(e) => setForm({ ...form, coach_id: e.target.value })}>
              <option value="">—</option>
              {coaches.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الهدف التدريبي' : 'Fitness Goal'}</label>
            <select className="pro-input" value={form.fitness_goal} onChange={(e) => setForm({ ...form, fitness_goal: e.target.value })}>
              <option value="Muscle Gain">{lang === 'ar' ? 'تضخيم وبناء عضل' : 'Muscle Gain'}</option>
              <option value="Weight Loss">{lang === 'ar' ? 'تخسيس وحرق دهون' : 'Weight Loss'}</option>
              <option value="Fitness">{lang === 'ar' ? 'لياقة بدنية عامة' : 'General Fitness'}</option>
              <option value="Rehab">{lang === 'ar' ? 'تأهيل وإصابات' : 'Rehabilitation'}</option>
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الحالة الصحية / إصابات' : 'Health / Injury Notes'}</label>
            <input className="pro-input" placeholder={lang === 'ar' ? 'ضغط، سكر، إصابة...' : 'None'} value={form.health_notes} onChange={(e) => setForm({ ...form, health_notes: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2.5 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer">
              {lang === 'ar' ? 'حفظ وطباعة الإيصال' : 'Save & Print Receipt'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member 360° Profile Modal */}
      <Modal
        open={profileOpen && Boolean(selectedProfile)}
        onClose={() => setProfileOpen(false)}
        title={selectedProfile?.member?.full_name || ''}
        subtitle={selectedProfile ? `#${selectedProfile.member.member_code} • ${selectedProfile.member.phone} • ${selectedProfile.member.plan_name}` : ''}
        maxWidth="max-w-4xl"
      >
        {selectedProfile && (
          <div className="space-y-6">
            {/* Top Summary & Perks */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <p className="text-[11px] text-slate-400">{t('status')}</p>
                <div className="mt-1.5"><StatusBadge status={selectedProfile.member.status} /></div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <p className="text-[11px] text-slate-400">{lang === 'ar' ? 'تاريخ الانتهاء' : 'End Date'}</p>
                <p className="font-mono-num font-extrabold text-base mt-1">{selectedProfile.member.end_date}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <p className="text-[11px] text-slate-400">{lang === 'ar' ? 'المتبقي (قسط)' : 'Balance Due'}</p>
                <p className={`font-mono-num font-extrabold text-base mt-1 ${selectedProfile.member.balance_due > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {selectedProfile.member.balance_due} {currencyLabel}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <p className="text-[11px] text-slate-400">{lang === 'ar' ? 'الرصيد الإضافي' : 'Perks Left'}</p>
                <div className="flex items-center gap-2 mt-1 text-xs font-bold">
                  <span title="Invitations" className="text-emerald-400">🎁 {selectedProfile.member.invitations_remaining}</span>
                  <span title="InBody" className="text-cyan-400">📊 {selectedProfile.member.inbody_remaining}</span>
                  <span title="Steam/Spa" className="text-amber-400">🔥 {selectedProfile.member.steam_remaining}</span>
                </div>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setSubAction('renew')} className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" /> {lang === 'ar' ? 'تجديد / ترقية' : 'Renew / Upgrade'}
              </button>
              {selectedProfile.member.status === 'frozen' ? (
                <button onClick={handleUnfreeze} className="px-3.5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer">
                  <BadgeCheck className="w-3.5 h-3.5" /> {lang === 'ar' ? 'فك التجميد' : 'Unfreeze'}
                </button>
              ) : (
                <button onClick={() => setSubAction('freeze')} className="px-3.5 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                  <Snowflake className="w-3.5 h-3.5" /> {lang === 'ar' ? 'تجميد (Freeze)' : 'Freeze'}
                </button>
              )}
              {selectedProfile.member.balance_due > 0 && (
                <button onClick={() => setSubAction('pay')} className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                  <CreditCard className="w-3.5 h-3.5" /> {lang === 'ar' ? 'سداد قسط' : 'Pay Balance'}
                </button>
              )}
              <button onClick={() => setSubAction('invite')} className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <Gift className="w-3.5 h-3.5 text-emerald-400" /> {lang === 'ar' ? 'دعوة ضيف' : 'Guest Invite'}
              </button>
              <button onClick={() => handleUsePerk('inbody')} className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <Activity className="w-3.5 h-3.5 text-cyan-400" /> {lang === 'ar' ? 'خصم InBody' : 'Use InBody'}
              </button>
              <button onClick={() => handleUsePerk('steam')} className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <Flame className="w-3.5 h-3.5 text-amber-400" /> {lang === 'ar' ? 'خصم Steam' : 'Use Steam'}
              </button>
              <button
                onClick={() => printMemberIdCard({ gymName: gymDisplayName, gymPhone: settings.gym_phone, member: selectedProfile.member })}
                className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> {lang === 'ar' ? 'كارت الباركود' : 'ID Card'}
              </button>
              <button
                onClick={() => handleDelete(selectedProfile.member.id)}
                className="ms-auto px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Inline Sub-Action Panel */}
            {subAction === 'renew' && (
              <form onSubmit={handleRenew} className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 grid sm:grid-cols-4 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="pro-label">{lang === 'ar' ? 'اختر الباقة الجديدة' : 'Select Plan'}</label>
                  <select
                    className="pro-input"
                    value={renewForm.plan_id}
                    onChange={(e) => {
                      const p = plans.find((x) => String(x.id) === e.target.value);
                      setRenewForm({ ...renewForm, plan_id: e.target.value, paid_amount: p ? String(p.price) : '' });
                    }}
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} — {p.price} {currencyLabel}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'المدفوع' : 'Paid'}</label>
                  <input type="number" className="pro-input font-mono-num" value={renewForm.paid_amount} onChange={(e) => setRenewForm({ ...renewForm, paid_amount: e.target.value })} />
                </div>
                <button type="submit" className="py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">
                  {lang === 'ar' ? 'تأكيد التجديد' : 'Confirm Renewal'}
                </button>
              </form>
            )}

            {subAction === 'freeze' && (
              <form onSubmit={handleFreeze} className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 grid sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'عدد أيام التجميد' : 'Freeze Days'}</label>
                  <input type="number" min={1} className="pro-input font-mono-num" value={freezeForm.days} onChange={(e) => setFreezeForm({ ...freezeForm, days: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'رسوم التجميد (إن وجد)' : 'Fee (Optional)'}</label>
                  <input type="number" min={0} className="pro-input font-mono-num" value={freezeForm.fee} onChange={(e) => setFreezeForm({ ...freezeForm, fee: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'السبب' : 'Reason'}</label>
                  <input className="pro-input" value={freezeForm.reason} onChange={(e) => setFreezeForm({ ...freezeForm, reason: e.target.value })} />
                </div>
                <button type="submit" className="py-2.5 px-4 rounded-xl bg-cyan-500 text-slate-950 font-extrabold text-xs cursor-pointer">
                  {lang === 'ar' ? 'تأكيد التجميد' : 'Apply Freeze'}
                </button>
              </form>
            )}

            {subAction === 'pay' && (
              <form onSubmit={handlePayBalance} className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 grid sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'المبلغ المسدد' : 'Payment Amount'}</label>
                  <input type="number" className="pro-input font-mono-num" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} required />
                </div>
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'طريقة الدفع' : 'Method'}</label>
                  <select className="pro-input" value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}>
                    <option value="cash">{t('cash')}</option>
                    <option value="visa">{t('visa')}</option>
                    <option value="instapay">{t('instapay')}</option>
                    <option value="vodafone_cash">{t('vodafone_cash')}</option>
                  </select>
                </div>
                <button type="submit" className="py-2.5 px-4 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs cursor-pointer">
                  {lang === 'ar' ? 'سداد الآن' : 'Record Payment'}
                </button>
              </form>
            )}

            {subAction === 'invite' && (
              <form onSubmit={handleInvite} className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 grid sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'اسم الضيف المدعو' : 'Guest Name'}</label>
                  <input className="pro-input" required value={inviteForm.guest_name} onChange={(e) => setInviteForm({ ...inviteForm, guest_name: e.target.value })} />
                </div>
                <div>
                  <label className="pro-label">{lang === 'ar' ? 'رقم هاتف الضيف' : 'Guest Phone'}</label>
                  <input className="pro-input" value={inviteForm.guest_phone} onChange={(e) => setInviteForm({ ...inviteForm, guest_phone: e.target.value })} />
                </div>
                <button type="submit" className="py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">
                  {lang === 'ar' ? 'تسجيل الدعوة' : 'Log Guest Invite'}
                </button>
              </form>
            )}

            {/* Payment & Attendance History */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <h4 className="font-bold text-xs uppercase text-slate-400 mb-3">
                  {lang === 'ar' ? 'سجل المدفوعات' : 'Payment History'} ({selectedProfile.payments.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                  {selectedProfile.payments.map((p: any) => (
                    <div key={p.id} className="flex justify-between items-center p-2 rounded-lg bg-white/[0.03]">
                      <div>
                        <span className="font-bold">{p.plan_name}</span>
                        <span className="text-slate-400 block">{p.created_at?.slice(0, 10)} • {p.payment_method}</span>
                      </div>
                      <span className="font-mono-num font-bold text-emerald-400">+{p.amount} {currencyLabel}</span>
                    </div>
                  ))}
                  {selectedProfile.payments.length === 0 && <p className="text-slate-500">—</p>}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <h4 className="font-bold text-xs uppercase text-slate-400 mb-3">
                  {lang === 'ar' ? 'آخر زيارات الجيم' : 'Recent Attendance'} ({selectedProfile.attendance.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                  {selectedProfile.attendance.map((a: any) => (
                    <div key={a.id} className="flex justify-between items-center p-2 rounded-lg bg-white/[0.03]">
                      <span className="font-mono-num">{a.created_at?.slice(0, 16)}</span>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                  {selectedProfile.attendance.length === 0 && <p className="text-slate-500">—</p>}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
