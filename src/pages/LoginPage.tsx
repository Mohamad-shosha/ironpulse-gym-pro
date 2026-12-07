import React, { useState } from 'react';
import { Lock, User, ArrowLeft, ArrowRight, ShieldCheck, Sparkles, Languages } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const { login, t, lang, setLang, settings, gymDisplayName, toast } = useApp();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(username, password);
      toast(lang === 'ar' ? 'مرحباً بك في لوحة التحكم!' : 'Welcome to the dashboard!', 'success');
    } catch (err: any) {
      toast(err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="always-dark min-h-screen relative flex items-center justify-center overflow-hidden bg-[#090B10] text-white p-4">
      {/* Cinematic Background Hero Image */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-35 scale-105"
        style={{ backgroundImage: `url('./assets/gym-hero.png')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-tr from-[#090B10] via-[#090B10]/85 to-emerald-950/35" />

      {/* Language Toggle Top Corner */}
      <button
        onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
        className="absolute top-6 end-6 z-20 flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 backdrop-blur-md text-xs font-bold transition"
      >
        <Languages className="w-4 h-4 text-emerald-400" />
        <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
      </button>

      {/* Main Split Glass Card */}
      <div className="relative z-10 w-full max-w-4xl grid md:grid-cols-2 rounded-3xl overflow-hidden glass-card border border-white/15 shadow-2xl">
        {/* Brand Visual Side */}
        <div className="hidden md:flex flex-col justify-between p-10 relative overflow-hidden bg-gradient-to-br from-emerald-950/60 via-[#0C111D] to-[#090B10]">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-luminosity"
            style={{ backgroundImage: `url('./assets/gym-hero.png')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/40 to-transparent" />

          <div className="relative z-10 flex items-center gap-3">
            <img
              src={settings.logo_url || './assets/gym-logo.png'}
              alt="Logo"
              className="w-12 h-12 rounded-2xl border border-emerald-400/40 shadow-lg shadow-emerald-500/20"
            />
            <div>
              <h2 className="font-extrabold text-lg">{gymDisplayName}</h2>
              <p className="text-xs text-emerald-400 font-semibold">IRONPULSE PRO v2.0</p>
            </div>
          </div>

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'نظام ديسك توب تجاري متكامل 100%' : '100% Commercial Desktop & LAN Suite'}</span>
            </div>
            <h1 className="text-3xl font-black leading-tight">
              {lang === 'ar'
                ? 'إدارة ناديك الرياضي باحترافية عالمية'
                : 'Run Your Fitness Club Like an Enterprise'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'باركود دخول فوري، اشتراكات وتجميد، تدريب شخصي PT، كلاسات، قياسات InBody، نقطة بيع كافيه ومكملات، شيفتات وخزينة دقيقة — بدون أي سيرفرات معقدة.'
                : 'Instant barcode gate, memberships & freezes, PT commissions, classes, InBody & diet builder, supplements POS, payroll, and shift cash reconciliation.'}
            </p>
          </div>
        </div>

        {/* Form Side */}
        <div className="p-8 sm:p-10 flex flex-col justify-center bg-[#0C101A]/90">
          <div className="mb-7">
            <div className="flex md:hidden items-center gap-3 mb-5">
              <img src="./assets/gym-logo.png" alt="Logo" className="w-10 h-10 rounded-xl" />
              <span className="font-extrabold text-lg">{gymDisplayName}</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">{t('loginTitle')}</h2>
            <p className="text-sm text-slate-400 mt-1">{t('loginSubtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="pro-label">{t('username')}</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pro-input ps-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="pro-label">{t('password')}</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pro-input ps-10"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-5 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? '...' : t('signIn')}</span>
              {lang === 'ar' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="mt-7 pt-6 border-t border-white/10">
            <p className="text-xs text-slate-400 font-semibold mb-2.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('demoAccounts')}</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: lang === 'ar' ? 'المدير' : 'Admin', u: 'admin', p: 'admin123' },
                { label: lang === 'ar' ? 'استقبال' : 'Reception', u: 'reception', p: '123456' },
                { label: lang === 'ar' ? 'كابتن' : 'Coach', u: 'coach', p: '123456' },
              ].map((acc) => (
                <button
                  key={acc.u}
                  type="button"
                  onClick={() => {
                    setUsername(acc.u);
                    setPassword(acc.p);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-500/30 text-xs font-bold transition text-center"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
