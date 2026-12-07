import React, { useEffect, useRef, useState } from 'react';
import {
  ScanBarcode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Volume2,
  UserCheck,
  Calendar,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import { playSound } from '../services/sound';
import { useApp } from '../context/AppContext';
import { PageHeader, StatusBadge } from '../components/UI';

export const CheckInKioskPage: React.FC = () => {
  const { t, lang, dark, currencyLabel } = useApp();
  const [query, setQuery] = useState('');
  const [checkinType, setCheckinType] = useState<'gym' | 'pt' | 'class'>('gym');
  const [result, setResult] = useState<any>(null);
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  const [scanning, setScanning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadTodayLogs = () => {
    api.get('/api/checkin').then(setTodayLogs).catch(() => {});
  };

  useEffect(() => {
    loadTodayLogs();
    inputRef.current?.focus();
  }, []);

  const handleScan = async (overrideCode?: string) => {
    const code = (overrideCode ?? query).trim();
    if (!code) return;
    setScanning(true);
    try {
      const res = await api.post('/api/checkin/scan', { query: code, checkin_type: checkinType });
      setResult(res);
      playSound(res.sound || 'success');
      setQuery('');
      loadTodayLogs();
    } catch {
      playSound('error');
    } finally {
      setScanning(false);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  };

  const statusStyles: Record<string, string> = dark
    ? {
        allowed: 'border-emerald-500/60 bg-gradient-to-br from-emerald-500/20 via-emerald-950/30 to-transparent',
        warning: 'border-amber-500/60 bg-gradient-to-br from-amber-500/20 via-amber-950/30 to-transparent',
        denied: 'border-rose-500/60 bg-gradient-to-br from-rose-500/25 via-rose-950/30 to-transparent',
      }
    : {
        allowed: 'border-emerald-400 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 shadow-lg shadow-emerald-500/10',
        warning: 'border-amber-400 bg-gradient-to-br from-amber-50 via-white to-yellow-50/70 shadow-lg shadow-amber-500/10',
        denied: 'border-rose-400 bg-gradient-to-br from-rose-50 via-white to-red-50/70 shadow-lg shadow-rose-500/10',
      };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('checkinTitle')}
        subtitle={t('checkinSubtitle')}
        actions={
          <div className="flex items-center gap-2 bg-white/[0.04] p-1 rounded-xl border border-white/10">
            {(['gym', 'pt', 'class'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setCheckinType(mode)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  checkinType === mode ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {mode === 'gym' ? (lang === 'ar' ? 'جيم' : 'Gym') : mode === 'pt' ? 'PT' : (lang === 'ar' ? 'كلاس' : 'Class')}
              </button>
            ))}
          </div>
        }
      />

      {/* Main Barcode Scanner Console */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/25 glow-emerald">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleScan();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <ScanBarcode className="w-6 h-6 text-emerald-400 absolute top-1/2 -translate-y-1/2 start-4" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('scanPlaceholder')}
              className="pro-input ps-13 py-4 text-base sm:text-lg font-bold tracking-wide"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="px-8 py-4 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-base shadow-lg shadow-emerald-500/25 transition cursor-pointer shrink-0"
          >
            {t('checkInBtn')}
          </button>
        </form>

        {/* Quick Demo Test Barcodes */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 flex items-center gap-1">
            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            {lang === 'ar' ? 'جرّب مسح سريع (بصوت التنبيه):' : 'Quick Test Scans (with Audio):'}
          </span>
          {[
            { code: '1001', label: '1001 (VIP نشط)' },
            { code: '1005', label: '1005 (قارب الانتهاء)' },
            { code: '1006', label: '1006 (مجمد)' },
            { code: '1007', label: '1007 (منتهي)' },
            { code: 'STF-101', label: 'STF-101 (حضور كابتن)' },
          ].map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => handleScan(item.code)}
              className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-500/40 font-mono-num font-semibold transition"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Scan Feedback Display */}
      {result && (
        <div className={`rounded-3xl p-6 sm:p-8 border-2 animate-enter ${statusStyles[result.status] || statusStyles.allowed}`}>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-2xl bg-black/30 border border-white/15 flex items-center justify-center shrink-0">
                {result.status === 'allowed' && <CheckCircle2 className="w-11 h-11 text-emerald-400" />}
                {result.status === 'warning' && <AlertTriangle className="w-11 h-11 text-amber-400" />}
                {result.status === 'denied' && <XCircle className="w-11 h-11 text-rose-400" />}
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-2xl sm:text-3xl font-black">
                    {result.kind === 'staff'
                      ? result.staff?.full_name
                      : result.member?.full_name || (lang === 'ar' ? 'غير مسجل' : 'Unknown')}
                  </h2>
                  <StatusBadge status={result.status} />
                </div>
                <p className="text-base sm:text-lg font-bold mt-1.5 text-slate-200">{result.message}</p>
                {result.member && (
                  <p className="text-xs text-slate-400 mt-1">
                    #{result.member.member_code} • {result.member.plan_name} • {result.member.phone}
                  </p>
                )}
              </div>
            </div>

            {result.member && (
              <div className="grid grid-cols-3 gap-3 w-full md:w-auto">
                <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 text-center">
                  <Calendar className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                  <p className="text-[11px] text-slate-400">{t('daysLeft')}</p>
                  <p className="text-xl font-black font-mono-num">{Math.max(0, result.daysLeft ?? 0)}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 text-center">
                  <Sparkles className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                  <p className="text-[11px] text-slate-400">{t('sessionsLeft')}</p>
                  <p className="text-xl font-black font-mono-num">
                    {result.member.sessions_total > 0
                      ? Math.max(0, result.member.sessions_total - result.member.sessions_used)
                      : '∞'}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 text-center">
                  <CreditCard className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                  <p className="text-[11px] text-slate-400">{t('balanceDue')}</p>
                  <p className={`text-xl font-black font-mono-num ${result.member.balance_due > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {result.member.balance_due} {currencyLabel}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Today's Attendance Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-bold flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-400" />
            <span>{t('todayLog')} ({todayLogs.length})</span>
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs uppercase bg-white/[0.02]">
                <th className="py-3 px-5 text-start">{lang === 'ar' ? 'الكود' : 'Code'}</th>
                <th className="py-3 px-5 text-start">{lang === 'ar' ? 'الاسم' : 'Member'}</th>
                <th className="py-3 px-5 text-start">{lang === 'ar' ? 'النوع' : 'Type'}</th>
                <th className="py-3 px-5 text-start">{lang === 'ar' ? 'الوقت' : 'Time'}</th>
                <th className="py-3 px-5 text-start">{t('status')}</th>
                <th className="py-3 px-5 text-start">{lang === 'ar' ? 'ملاحظات' : 'Note'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {todayLogs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.03] transition">
                  <td className="py-3 px-5 font-mono-num font-bold text-emerald-400">#{log.member_code}</td>
                  <td className="py-3 px-5 font-bold">{log.member_name}</td>
                  <td className="py-3 px-5 uppercase text-xs font-bold text-slate-300">{log.checkin_type}</td>
                  <td className="py-3 px-5 font-mono-num text-slate-400">{log.created_at?.slice(11, 16)}</td>
                  <td className="py-3 px-5"><StatusBadge status={log.status} /></td>
                  <td className="py-3 px-5 text-slate-400 text-xs">{log.note}</td>
                </tr>
              ))}
              {todayLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    {lang === 'ar' ? 'لم يتم تسجيل دخول اليوم بعد' : 'No check-ins recorded today yet'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
