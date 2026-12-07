import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../services/api';
import { Lang, translations, TranslationKey } from '../i18n/translations';

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: 'admin' | 'manager' | 'receptionist' | 'coach';
  phone?: string;
}

export interface GymSettings {
  gym_name: string;
  gym_name_ar: string;
  gym_tagline: string;
  gym_phone: string;
  gym_address: string;
  currency: string;
  currency_ar: string;
  receipt_footer: string;
  whatsapp_country_code: string;
  working_hours: string;
  logo_url: string;
  lan_ips?: string[];
  [key: string]: any;
}

export interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface AppContextType {
  user: User | null;
  authLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
  dark: boolean;
  toggleTheme: () => void;
  settings: GymSettings;
  refreshSettings: () => Promise<void>;
  currencyLabel: string;
  gymDisplayName: string;
  toast: (message: string, type?: ToastItem['type']) => void;
  toasts: ToastItem[];
  dismissToast: (id: number) => void;
}

const defaultSettings: GymSettings = {
  gym_name: 'IronPulse Gym & Fitness',
  gym_name_ar: 'أيرون بالس جيم آند فيتنس',
  gym_tagline: 'Elite Athletic Performance Center',
  gym_phone: '01012345678',
  gym_address: 'Nasr City, Cairo, Egypt',
  currency: 'EGP',
  currency_ar: 'ج.م',
  receipt_footer: 'Thank you for training with us!',
  whatsapp_country_code: '20',
  working_hours: '06:00 AM - 01:00 AM',
  logo_url: './assets/gym-logo.png',
};

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('ironpulse_lang') as Lang) || 'ar');
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem('ironpulse_theme') !== 'light');
  const [settings, setSettings] = useState<GymSettings>(defaultSettings);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('ironpulse_lang', l);
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((d) => {
      const next = !d;
      localStorage.setItem('ironpulse_theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await api.get<GymSettings>('/api/settings/public');
      setSettings((prev) => ({ ...prev, ...data }));
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    const token = getToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    api
      .get<User>('/api/auth/me')
      .then((u) => setUser(u))
      .catch(() => setToken(null))
      .finally(() => setAuthLoading(false));

    const handleUnauth = () => setUser(null);
    window.addEventListener('ironpulse:unauthorized', handleUnauth);
    return () => window.removeEventListener('ironpulse:unauthorized', handleUnauth);
  }, [refreshSettings]);

  const login = async (username: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>('/api/auth/login', { username, password });
    setToken(res.token);
    setUser(res.user);
    await refreshSettings();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const t = useCallback((key: TranslationKey) => translations[lang][key] || key, [lang]);

  const currencyLabel = lang === 'ar' ? settings.currency_ar || 'ج.م' : settings.currency || 'EGP';
  const gymDisplayName = lang === 'ar' ? settings.gym_name_ar || settings.gym_name : settings.gym_name;

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        login,
        logout,
        lang,
        setLang,
        t,
        dark,
        toggleTheme,
        settings,
        refreshSettings,
        currencyLabel,
        gymDisplayName,
        toast,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
