import React, { useEffect, useState } from 'react';
import {
  Users,
  ScanBarcode,
  TrendingUp,
  Wallet,
  AlertTriangle,
  UserPlus,
  ShoppingBag,
  Ticket,
  MessageCircle,
  Clock,
  PackageOpen,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { StatCard, StatusBadge } from '../components/UI';
import { PageId } from '../components/Layout';

const CAT_COLORS = ['#10B981', '#06B6D4', '#F59E0B', '#8B5CF6', '#EC4899', '#F43F5E'];

const CATEGORY_LABELS: Record<string, { ar: string; en: string }> = {
  subscription: { ar: 'الاشتراكات', en: 'Memberships' },
  pt: { ar: 'التدريب الشخصي', en: 'Personal Training' },
  pos: { ar: 'المكملات والكافيه', en: 'POS Store' },
  class: { ar: 'الكلاسات', en: 'Classes' },
  day_pass: { ar: 'التذاكر اليومية', en: 'Day Passes' },
};

export const DashboardPage: React.FC<{ onNavigate: (p: PageId) => void }> = ({ onNavigate }) => {
  const { t, lang, dark, currencyLabel, gymDisplayName, settings, user } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const openWhatsApp = (phone: string, name: string, endDate: string) => {
    const clean = phone.replace(/\D/g, '').replace(/^0/, '');
    const cc = settings.whatsapp_country_code || '20';
    const msg =
      lang === 'ar'
        ? `أهلاً كابتن ${name} 💪، نذكرك أن اشتراكك في ${gymDisplayName} سينتهي يوم ${endDate}. يسعدنا تجديد اشتراكك والاستفادة بأقوى العروض!`
        : `Hi ${name}! Reminder that your membership at ${gymDisplayName} expires on ${endDate}. Renew today to keep your streak alive!`;
    window.open(`https://wa.me/${cc}${clean}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card h-32 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  const { kpis, expiringSoon, recentCheckIns, lowStockProducts, revenueSeries, revenueByCategory } = data;
  const catChartData = (revenueByCategory || []).map((c: any) => ({
    name: CATEGORY_LABELS[c.category]?.[lang] || c.category,
    total: Math.round(c.total),
  }));

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <div className="always-dark relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#090B10]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-45"
          style={{ backgroundImage: `url('./assets/gym-hero.png')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#090B10]/95 via-[#090B10]/85 to-emerald-950/60" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              {t('welcomeBack')}، {user?.full_name}
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white mt-1.5 tracking-tight">
              {gymDisplayName}
            </h1>
            <p className="text-sm text-slate-300 mt-1.5">
              {lang === 'ar'
                ? `إجمالي الأعضاء المسجلين: ${kpis.totalMembers} عضو • ${kpis.activeMembers} نشط • ${kpis.frozenMembers} مجمد • ${kpis.expiredMembers} منتهي`
                : `Total Club Roster: ${kpis.totalMembers} members • ${kpis.activeMembers} active • ${kpis.frozenMembers} frozen • ${kpis.expiredMembers} expired`}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('checkin')}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/25 transition cursor-pointer"
            >
              <ScanBarcode className="w-4 h-4" />
              <span>{t('scanBarcode')}</span>
            </button>
            <button
              onClick={() => onNavigate('members')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs flex items-center gap-2 backdrop-blur-md transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-emerald-400" />
              <span>{t('newMember')}</span>
            </button>
            <button
              onClick={() => onNavigate('pos')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs flex items-center gap-2 backdrop-blur-md transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span>{t('newPosSale')}</span>
            </button>
            <button
              onClick={() => onNavigate('daypasses')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs flex items-center gap-2 backdrop-blur-md transition cursor-pointer"
            >
              <Ticket className="w-4 h-4 text-cyan-400" />
              <span>{t('newDayPass')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          label={t('activeMembers')}
          value={kpis.activeMembers}
          subtext={`${kpis.expiringSoonCount} ${t('expiringSoon')}`}
          icon={<Users className="w-6 h-6" />}
          accent="emerald"
          onClick={() => onNavigate('members')}
        />
        <StatCard
          label={t('todayCheckIns')}
          value={kpis.todayCheckIns}
          subtext={lang === 'ar' ? 'تسجيل دخول بالباركود اليوم' : 'Barcode scans today'}
          icon={<ScanBarcode className="w-6 h-6" />}
          accent="cyan"
          onClick={() => onNavigate('checkin')}
        />
        <StatCard
          label={t('todayRevenue')}
          value={`${kpis.todayIncome.toLocaleString()} ${currencyLabel}`}
          subtext={`${lang === 'ar' ? 'مصروفات اليوم' : 'Expenses'}: ${kpis.todayExpenses.toLocaleString()}`}
          icon={<Wallet className="w-6 h-6" />}
          accent="amber"
          onClick={() => onNavigate('finance')}
        />
        <StatCard
          label={t('monthNetProfit')}
          value={`${kpis.monthNetProfit.toLocaleString()} ${currencyLabel}`}
          subtext={`${lang === 'ar' ? 'إيراد الشهر' : 'Monthly Gross'}: ${kpis.monthIncome.toLocaleString()}`}
          icon={<TrendingUp className="w-6 h-6" />}
          accent="violet"
          onClick={() => onNavigate('finance')}
        />
        <StatCard
          label={t('pendingBalances')}
          value={`${kpis.pendingBalancesTotal.toLocaleString()} ${currencyLabel}`}
          subtext={`${kpis.pendingBalancesCount} ${lang === 'ar' ? 'أعضاء عليهم متبقي' : 'members with dues'}`}
          icon={<AlertTriangle className="w-6 h-6" />}
          accent="rose"
          onClick={() => onNavigate('members')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base">{t('revenueOverview')}</h3>
            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              14 {lang === 'ar' ? 'يوم' : 'Days'}
            </span>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={dark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)'} />
                <XAxis dataKey="date" stroke={dark ? '#64748B' : '#475569'} fontSize={11} />
                <YAxis stroke={dark ? '#64748B' : '#475569'} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: dark ? '#0F172A' : '#FFFFFF',
                    border: dark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #E2E8F0',
                    borderRadius: '12px',
                    color: dark ? '#FFFFFF' : '#0F172A',
                    boxShadow: '0 10px 25px rgba(15,23,42,0.12)',
                  }}
                />
                <Area type="monotone" dataKey="income" name={lang === 'ar' ? 'الإيرادات' : 'Income'} stroke="#10B981" strokeWidth={2.5} fill="url(#incGrad)" />
                <Area type="monotone" dataKey="expense" name={lang === 'ar' ? 'المصروفات' : 'Expenses'} stroke="#F43F5E" strokeWidth={2} fill="url(#expGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h3 className="font-bold text-base mb-4">{t('revenueBySource')}</h3>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catChartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)'} horizontal={false} />
                <XAxis type="number" stroke={dark ? '#64748B' : '#475569'} fontSize={11} />
                <YAxis type="category" dataKey="name" stroke={dark ? '#94A3B8' : '#334155'} fontSize={11} width={92} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: dark ? '#0F172A' : '#FFFFFF',
                    border: dark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #E2E8F0',
                    borderRadius: '12px',
                    color: dark ? '#FFFFFF' : '#0F172A',
                    boxShadow: '0 10px 25px rgba(15,23,42,0.12)',
                  }}
                />
                <Bar dataKey="total" radius={[0, 8, 8, 0]} barSize={22}>
                  {catChartData.map((_: any, idx: number) => (
                    <Cell key={idx} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Expiring Soon with 1-Click WhatsApp */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>{t('expiringMemberships')}</span>
            </h3>
            <button onClick={() => onNavigate('members')} className="text-xs text-emerald-400 hover:underline flex items-center gap-0.5">
              <span>{t('all')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {expiringSoon.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">
                {lang === 'ar' ? 'لا توجد اشتراكات قاربت على الانتهاء 🎉' : 'No memberships expiring this week'}
              </p>
            ) : (
              expiringSoon.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{m.full_name}</p>
                    <p className="text-xs text-slate-400 truncate">
                      #{m.member_code} • {lang === 'ar' ? 'ينتهي' : 'Ends'} <span className="text-amber-400 font-mono-num">{m.end_date}</span>
                    </p>
                  </div>
                  {m.phone && (
                    <button
                      onClick={() => openWhatsApp(m.phone, m.full_name, m.end_date)}
                      title="WhatsApp Reminder"
                      className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 transition shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Check-In Feed */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span>{t('liveCheckIns')}</span>
            </h3>
            <button onClick={() => onNavigate('checkin')} className="text-xs text-cyan-400 hover:underline">
              {t('scanBarcode')}
            </button>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {recentCheckIns.map((log: any) => (
              <div key={log.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{log.member_name}</p>
                  <p className="text-xs text-slate-400 truncate">
                    #{log.member_code} • <span className="font-mono-num">{log.created_at?.slice(11, 16)}</span>
                  </p>
                </div>
                <StatusBadge status={log.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Store Alerts */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <PackageOpen className="w-4 h-4 text-rose-400" />
              <span>{t('lowStockAlerts')}</span>
            </h3>
            <button onClick={() => onNavigate('pos')} className="text-xs text-emerald-400 hover:underline">
              POS
            </button>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">
                {lang === 'ar' ? 'جميع أصناف المخزون متوفرة بشكل ممتاز ✅' : 'All store inventory levels are healthy'}
              </p>
            ) : (
              lowStockProducts.map((p: any) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-rose-500/5 border border-rose-500/20">
                  <span className="text-sm font-bold truncate">{p.name}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 font-mono-num text-xs font-extrabold shrink-0">
                    {p.stock} {lang === 'ar' ? 'متبقي' : 'left'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
