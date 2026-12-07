import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ScanBarcode,
  Users,
  Layers,
  Ticket,
  CalendarDays,
  Dumbbell,
  Activity,
  ShoppingBag,
  UserCheck,
  Wallet,
  Wrench,
  Settings,
  Sun,
  Moon,
  Languages,
  LogOut,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TranslationKey } from '../i18n/translations';
import { api } from '../services/api';

export type PageId =
  | 'dashboard'
  | 'checkin'
  | 'members'
  | 'plans'
  | 'daypasses'
  | 'classes'
  | 'pt'
  | 'inbody'
  | 'pos'
  | 'staff'
  | 'finance'
  | 'equipment'
  | 'settings';

interface NavItem {
  id: PageId;
  labelKey: TranslationKey;
  icon: React.ReactNode;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', labelKey: 'nav_dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'checkin', labelKey: 'nav_checkin', icon: <ScanBarcode className="w-4 h-4" /> },
  { id: 'members', labelKey: 'nav_members', icon: <Users className="w-4 h-4" /> },
  { id: 'plans', labelKey: 'nav_plans', icon: <Layers className="w-4 h-4" /> },
  { id: 'daypasses', labelKey: 'nav_daypasses', icon: <Ticket className="w-4 h-4" /> },
  { id: 'classes', labelKey: 'nav_classes', icon: <CalendarDays className="w-4 h-4" /> },
  { id: 'pt', labelKey: 'nav_pt', icon: <Dumbbell className="w-4 h-4" /> },
  { id: 'inbody', labelKey: 'nav_inbody', icon: <Activity className="w-4 h-4" /> },
  { id: 'pos', labelKey: 'nav_pos', icon: <ShoppingBag className="w-4 h-4" /> },
  { id: 'staff', labelKey: 'nav_staff', icon: <UserCheck className="w-4 h-4" /> },
  { id: 'finance', labelKey: 'nav_finance', icon: <Wallet className="w-4 h-4" /> },
  { id: 'equipment', labelKey: 'nav_equipment', icon: <Wrench className="w-4 h-4" /> },
  { id: 'settings', labelKey: 'nav_settings', icon: <Settings className="w-4 h-4" /> },
];

export const Layout: React.FC<{
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}> = ({ activePage, onNavigate, children }) => {
  const { user, logout, lang, setLang, t, dark, toggleTheme, settings, gymDisplayName } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clock, setClock] = useState(new Date());
  const [hasOpenShift, setHasOpenShift] = useState<boolean>(true);

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    api
      .get('/api/finance')
      .then((res) => setHasOpenShift(Boolean(res.activeShift)))
      .catch(() => {});
  }, [activePage]);

  const timeStr = clock.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = clock.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10">
        <div className="w-11 h-11 rounded-2xl overflow-hidden bg-emerald-500/10 border border-emerald-500/30 shrink-0 shadow-lg shadow-emerald-500/10">
          <img
            src={settings.logo_url || './assets/gym-logo.png'}
            alt="Logo"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <h2 className="font-extrabold text-sm tracking-tight truncate">{gymDisplayName}</h2>
          <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
            <Zap className="w-3 h-3" /> PRO v2.0
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-l from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/25'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <span className={isActive ? 'text-slate-950' : 'text-emerald-400/80'}>{item.icon}</span>
              <span className="truncate">{t(item.labelKey)}</span>
              {item.id === 'checkin' && !isActive && (
                <span className="ms-auto w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-extrabold flex items-center justify-center text-sm shrink-0">
            {user?.full_name?.slice(0, 1) || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold truncate">{user?.full_name}</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            title={t('logout')}
            className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 glass-panel border-e border-white/10 flex-col sticky top-0 h-screen z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 glass-panel h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 glass-panel border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl hover:bg-white/10"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              onClick={() => onNavigate('checkin')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 text-xs font-bold transition"
            >
              <ScanBarcode className="w-4 h-4" />
              <span>{t('scanBarcode')}</span>
            </button>

            <button
              onClick={() => onNavigate('finance')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                hasOpenShift
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${hasOpenShift ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span>{hasOpenShift ? t('shiftOpen') : t('shiftClosed')}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Clock */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
              <span className="font-mono-num font-bold text-emerald-400">{timeStr}</span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">{dateStr}</span>
            </div>

            {/* Language Switch */}
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-bold transition"
              title="Switch Language"
            >
              <Languages className="w-4 h-4 text-cyan-400" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {/* Dark/Light Toggle */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-bold transition cursor-pointer"
              title="Toggle Theme"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
              <span className="hidden sm:inline">{dark ? (lang === 'ar' ? 'فاتح' : 'Light') : (lang === 'ar' ? 'داكن' : 'Dark')}</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto animate-enter">
          {children}
        </main>
      </div>
    </div>
  );
};
