import React, { useEffect, useState } from 'react';
import { Settings, Download, Upload, Shield, Wifi, Save, UserPlus, Trash2, RotateCcw, Image as ImageIcon, Database } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/UI';

export const SettingsPage: React.FC = () => {
  const { t, lang, settings, refreshSettings, user, toast } = useApp();
  const [form, setForm] = useState<any>(settings);
  const [users, setUsers] = useState<any[]>([]);
  const [newUser, setNewUser] = useState({ username: '', password: '', full_name: '', role: 'receptionist' });

  useEffect(() => {
    setForm(settings);
    if (user?.role === 'admin' || user?.role === 'manager') {
      api.get('/api/auth/users').then(setUsers).catch(() => {});
    }
  }, [settings, user]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/api/settings', form);
      await refreshSettings();
      toast(lang === 'ar' ? 'تم حفظ إعدادات وهوية الجيم بنجاح!' : 'White-label gym settings saved!', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      toast(lang === 'ar' ? 'حجم اللوجو يجب أن يكون أقل من 1.5 ميجا' : 'Logo must be under 1.5MB', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev: any) => ({ ...prev, logo_url: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFactoryReset = async () => {
    const msg =
      lang === 'ar'
        ? 'تحذير: سيتم مسح جميع البيانات التجريبية (الأعضاء، المبيعات، الشيفتات، الحضور، الموظفين) وتجهيز السيستم فارغاً تماماً لبدء العمل الفعلي في الجيم (مع الاحتفاظ بحساب الأدمن والباقات وإعدادات الجيم). هل أنت متأكد؟'
        : 'Warning: This clears all demo members, sales, shifts, attendance & staff to start clean for a real gym (keeping Admin account, plans & branding). Continue?';
    if (!confirm(msg)) return;
    try {
      await api.post('/api/settings/reset-demo', { keepPlans: true });
      toast(lang === 'ar' ? 'تم تصفير البيانات التجريبية بنجاح! السيستم جاهز للعمل الفعلي.' : 'Demo data cleared! Ready for production.', 'success');
      setTimeout(() => window.location.reload(), 1200);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const [importingSql, setImportingSql] = useState(false);

  const handleImportLegacySql = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const msg =
      lang === 'ar'
        ? `هل تريد استيراد داتابيز السيستم القديم (${file.name}) واستبدال البيانات التجريبية بكل المشتركين والباركودات والباقات والموظفين والحسابات؟`
        : `Import legacy MySQL backup (${file.name}) and replace current data with all members, barcodes, plans, staff, and transactions?`;
    if (!confirm(msg)) {
      e.target.value = '';
      return;
    }
    const fd = new FormData();
    fd.append('sqlfile', file);
    setImportingSql(true);
    try {
      const res = await api.post('/api/settings/import-legacy-sql', fd);
      const s = res.summary;
      toast(
        lang === 'ar'
          ? `تم الاستيراد بنجاح! ${s.members} مشترك • ${s.plans} باقة • ${s.staff} موظف • ${s.transactions} قيد مالي`
          : `Imported! ${s.members} members • ${s.plans} plans • ${s.staff} staff • ${s.transactions} transactions`,
        'success'
      );
      setTimeout(() => window.location.reload(), 1600);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setImportingSql(false);
      e.target.value = '';
    }
  };

  const handleRestoreDb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm(lang === 'ar' ? 'هل تريد استعادة هذه النسخة الاحتياطية واستبدال البيانات الحالية؟' : 'Restore this backup and overwrite current data?')) return;
    const fd = new FormData();
    fd.append('database', file);
    try {
      await api.post('/api/settings/restore', fd);
      toast(lang === 'ar' ? 'تمت استعادة قاعدة البيانات بنجاح! جاري التحديث...' : 'Database restored! Reloading...', 'success');
      setTimeout(() => window.location.reload(), 1200);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/auth/users', newUser);
      toast(lang === 'ar' ? 'تم إنشاء الحساب بنجاح' : 'User account created', 'success');
      setNewUser({ username: '', password: '', full_name: '', role: 'receptionist' });
      api.get('/api/auth/users').then(setUsers);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_settings')}
        subtitle={lang === 'ar' ? 'تخصيص هوية الجيم (White-Label للتركيب في أي جيم)، إدارة المستخدمين، والنسخ الاحتياطي' : 'White-label branding for any gym, LAN multi-device access, RBAC accounts & SQLite backups'}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* White-Label Gym Branding */}
        <form onSubmit={handleSaveSettings} className="lg:col-span-2 glass-card rounded-2xl p-6 space-y-4">
          <h3 className="font-extrabold text-base flex items-center gap-2 pb-3 border-b border-white/10">
            <Settings className="w-5 h-5 text-emerald-400" />
            <span>{lang === 'ar' ? 'هوية الجيم والفواتير (White-Label Branding)' : 'White-Label Gym Identity'}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="pro-label">{lang === 'ar' ? 'اسم الجيم (بالعربي)' : 'Gym Name (Arabic)'}</label>
              <input className="pro-input" value={form.gym_name_ar || ''} onChange={(e) => setForm({ ...form, gym_name_ar: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'اسم الجيم (بالإنجليزية)' : 'Gym Name (English)'}</label>
              <input className="pro-input" value={form.gym_name || ''} onChange={(e) => setForm({ ...form, gym_name: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'رقم الهاتف / الاستقبال' : 'Reception Phone'}</label>
              <input className="pro-input font-mono-num" value={form.gym_phone || ''} onChange={(e) => setForm({ ...form, gym_phone: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'كود الدولة للواتساب (مصر = 20)' : 'WhatsApp Country Code'}</label>
              <input className="pro-input font-mono-num" value={form.whatsapp_country_code || '20'} onChange={(e) => setForm({ ...form, whatsapp_country_code: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'العملة (عربي)' : 'Currency (AR)'}</label>
              <input className="pro-input" value={form.currency_ar || 'ج.م'} onChange={(e) => setForm({ ...form, currency_ar: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'العملة (إنجليزي)' : 'Currency (EN)'}</label>
              <input className="pro-input" value={form.currency || 'EGP'} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="pro-label">{lang === 'ar' ? 'عنوان الجيم' : 'Club Address'}</label>
              <input className="pro-input" value={form.gym_address || ''} onChange={(e) => setForm({ ...form, gym_address: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="pro-label">{lang === 'ar' ? 'رسالة أسفل الإيصال المطبوع' : 'Thermal Receipt Footer'}</label>
              <input className="pro-input" value={form.receipt_footer || ''} onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })} />
            </div>
            <div className="sm:col-span-2 flex items-center gap-4 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <img src={form.logo_url || './assets/gym-logo.png'} alt="Gym Logo" className="w-12 h-12 rounded-xl object-cover border border-emerald-500/30" />
              <div className="flex-1">
                <p className="text-xs font-bold">{lang === 'ar' ? 'لوجو الجيم (يظهر في القائمة وشاشة الدخول)' : 'Custom Gym Logo'}</p>
                <p className="text-[11px] text-slate-400">{lang === 'ar' ? 'ارفع شعار العميل لتخصيص السيستم بالكامل' : 'Upload client gym logo for full white-label branding'}</p>
              </div>
              <label className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
                <ImageIcon className="w-4 h-4 text-emerald-400" />
                <span>{lang === 'ar' ? 'تغيير اللوجو' : 'Upload'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              </label>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer">
              <Save className="w-4 h-4" />
              <span>{lang === 'ar' ? 'حفظ التغييرات' : 'Save Branding'}</span>
            </button>
          </div>
        </form>

        {/* Backup, Restore & LAN Access */}
        <div className="space-y-5">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Download className="w-5 h-5 text-cyan-400" />
              <span>{lang === 'ar' ? 'النسخ الاحتياطي لقاعدة البيانات' : 'SQLite Backup & Restore'}</span>
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {lang === 'ar'
                ? 'احتفظ بنسخة احتياطية كاملة (ملف واحد .db) في ثانية واحدة، ويمكنك نقلها لأي جهاز كمبيوتر آخر بضغطة زر — بدون MySQL أو AppServ!'
                : 'Download your entire gym database as a single portable .db file, or restore on any machine in one click.'}
            </p>
            <a
              href={api.downloadUrl('/api/settings/backup')}
              className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تحميل نسخة احتياطية الآن (.db)' : 'Download Backup (.db)'}</span>
            </a>
            {user?.role === 'admin' && (
              <>
                <label className="w-full py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
                  <Database className="w-4 h-4" />
                  <span>
                    {importingSql
                      ? (lang === 'ar' ? 'جاري استيراد ملف .sql القديم...' : 'Importing legacy .sql...')
                      : (lang === 'ar' ? 'استيراد داتابيز السيستم القديم (gym.sql)' : 'Import Legacy MySQL Backup (.sql)')}
                  </span>
                  <input type="file" accept=".sql" disabled={importingSql} className="hidden" onChange={handleImportLegacySql} />
                </label>
                <label className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/15 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
                  <Upload className="w-4 h-4 text-amber-400" />
                  <span>{lang === 'ar' ? 'استعادة نسخة احتياطية (.db)' : 'Restore from Backup (.db)'}</span>
                  <input type="file" accept=".db,.sqlite" className="hidden" onChange={handleRestoreDb} />
                </label>
                <button
                  type="button"
                  onClick={handleFactoryReset}
                  className="w-full py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'تصفير البيانات التجريبية لجيم جديد' : 'Reset Demo Data (Fresh Gym)'}</span>
                </button>
              </>
            )}
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-3 border border-emerald-500/20">
            <h3 className="font-extrabold text-sm flex items-center gap-2">
              <Wifi className="w-4 h-4 text-emerald-400" />
              <span>{lang === 'ar' ? 'التشغيل على شبكة الجيم الداخلية (LAN)' : 'Local Gym Network (LAN) Access'}</span>
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'ar'
                ? 'يمكن لأي جهاز استقبال ثاني أو تابلت الكباتن على نفس الواي فاي فتح السيستم مباشرة من الرابط:'
                : 'Any second reception PC or coach tablet on the same Wi-Fi can open the system at:'}
            </p>
            <div className="space-y-1.5">
              {(settings.lan_ips && settings.lan_ips.length > 0 ? settings.lan_ips : ['127.0.0.1']).map((ip: string) => (
                <div key={ip} className="px-3 py-2 rounded-xl bg-black/40 border border-white/10 font-mono-num text-xs text-emerald-400 select-all" dir="ltr">
                  http://{ip}:4545
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* User Accounts RBAC (Admin Only) */}
      {user?.role === 'admin' && (
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <Shield className="w-5 h-5 text-violet-400" />
            <span>{lang === 'ar' ? 'حسابات وصلاحيات المستخدمين (RBAC)' : 'User Accounts & Role Permissions'}</span>
          </h3>

          <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div>
              <label className="pro-label">{lang === 'ar' ? 'الاسم' : 'Full Name'}</label>
              <input className="pro-input" required value={newUser.full_name} onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{t('username')}</label>
              <input className="pro-input" required value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{t('password')}</label>
              <input type="password" className="pro-input" required value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'الصلاحية' : 'Role'}</label>
              <select className="pro-input" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                <option value="receptionist">Receptionist</option>
                <option value="coach">Coach</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button type="submit" className="py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
              <UserPlus className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إضافة حساب' : 'Create'}</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {users.map((u) => (
              <div key={u.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{u.full_name}</p>
                  <p className="text-xs text-slate-400 font-mono-num">@{u.username} • <span className="text-emerald-400 uppercase">{u.role}</span></p>
                </div>
                {u.id !== user.id && (
                  <button
                    onClick={async () => { if (confirm('Delete user?')) { await api.del(`/api/auth/users/${u.id}`); api.get('/api/auth/users').then(setUsers); } }}
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
