import React from 'react';
import { X, CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-enter" onClick={onClose}>
      <div
        className={`glass-card w-full ${maxWidth} rounded-2xl overflow-hidden max-h-[92vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h3 className="text-lg font-bold tracking-tight">{title}</h3>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'emerald' | 'cyan' | 'amber' | 'rose' | 'violet';
  onClick?: () => void;
}> = ({ label, value, subtext, icon, accent = 'emerald', onClick }) => {
  const accentStyles = {
    emerald: 'from-emerald-500/20 to-emerald-500/5 text-emerald-400 border-emerald-500/20',
    cyan: 'from-cyan-500/20 to-cyan-500/5 text-cyan-400 border-cyan-500/20',
    amber: 'from-amber-500/20 to-amber-500/5 text-amber-400 border-amber-500/20',
    rose: 'from-rose-500/20 to-rose-500/5 text-rose-400 border-rose-500/20',
    violet: 'from-violet-500/20 to-violet-500/5 text-violet-400 border-violet-500/20',
  };

  return (
    <div
      onClick={onClick}
      className={`glass-card rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/30 ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono-num mt-2 tracking-tight truncate">{value}</p>
          {subtext && <p className="text-xs text-slate-400 mt-1.5 truncate">{subtext}</p>}
        </div>
        <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${accentStyles[accent]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const { lang } = useApp();
  const map: Record<string, { labelAr: string; labelEn: string; cls: string }> = {
    active: { labelAr: 'نشط', labelEn: 'Active', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    allowed: { labelAr: 'مسموح', labelEn: 'Allowed', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    excellent: { labelAr: 'ممتاز', labelEn: 'Excellent', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    open: { labelAr: 'مفتوح', labelEn: 'Open', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    frozen: { labelAr: 'مجمد', labelEn: 'Frozen', cls: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
    good: { labelAr: 'جيد', labelEn: 'Good', cls: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
    warning: { labelAr: 'تنبيه', labelEn: 'Warning', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
    needs_service: { labelAr: 'يحتاج صيانة', labelEn: 'Needs Service', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
    expired: { labelAr: 'منتهي', labelEn: 'Expired', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
    denied: { labelAr: 'مرفوض', labelEn: 'Denied', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
    out_of_order: { labelAr: 'خارج الخدمة', labelEn: 'Out of Order', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
    completed: { labelAr: 'مكتمل', labelEn: 'Completed', cls: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
    closed: { labelAr: 'مغلق', labelEn: 'Closed', cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
  };
  const info = map[status] || { labelAr: status, labelEn: status, cls: 'bg-slate-500/15 text-slate-300 border-slate-500/30' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${info.cls}`}>
      {lang === 'ar' ? info.labelAr : info.labelEn}
    </span>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
    error: <XCircle className="w-5 h-5 text-rose-400 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
    info: <Info className="w-5 h-5 text-cyan-400 shrink-0" />,
  };

  return (
    <div className="fixed bottom-5 left-5 z-[100] flex flex-col gap-2.5 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => dismissToast(t.id)}
          className="glass-card px-4 py-3 rounded-xl flex items-center gap-3 cursor-pointer border-white/15 animate-enter"
        >
          {icons[t.type]}
          <span className="text-sm font-semibold">{t.message}</span>
        </div>
      ))}
    </div>
  );
};
