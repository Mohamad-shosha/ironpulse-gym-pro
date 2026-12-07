import React, { useEffect, useState } from 'react';
import { Ticket, Printer, Trash2, Zap } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/UI';
import { printThermalReceipt } from '../services/printer';

const PRESETS = [
  { label: 'تذكرة دخول يوم واحد — جيم', price: 150 },
  { label: 'تذكرة يوم واحد — سيدات', price: 120 },
  { label: 'جلسة InBody وتحليل جسم', price: 120 },
  { label: 'جلسة سونا وبخار (Steam/Spa)', price: 100 },
  { label: 'حصة كلاس منفردة', price: 130 },
];

export const DayPassesPage: React.FC = () => {
  const { t, lang, currencyLabel, gymDisplayName, settings, user, toast } = useApp();
  const [passes, setPasses] = useState<any[]>([]);
  const [form, setForm] = useState({
    guest_name: '',
    phone: '',
    service_type: PRESETS[0].label,
    quantity: 1,
    unit_price: PRESETS[0].price,
    payment_method: 'cash',
  });

  const load = () => api.get('/api/daypasses').then(setPasses);
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.post('/api/daypasses', form);
      toast(lang === 'ar' ? 'تم إصدار التذكرة وتسجيل الإيراد!' : 'Day pass issued!', 'success');
      setForm({ ...form, guest_name: '', phone: '', quantity: 1 });
      load();
      printThermalReceipt({
        gymName: gymDisplayName,
        gymPhone: settings.gym_phone,
        gymAddress: settings.gym_address,
        footer: settings.receipt_footer,
        currency: currencyLabel,
        title: lang === 'ar' ? 'تذكرة دخول / خدمة منفردة' : 'Day Pass Ticket',
        receiptNo: `DP-${created.id}`,
        customerName: created.guest_name,
        paymentMethod: created.payment_method,
        handledBy: user?.full_name || 'Reception',
        items: [{ label: created.service_type, qty: created.quantity, price: created.total_price }],
        total: created.total_price,
      });
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_daypasses')}
        subtitle={lang === 'ar' ? 'إصدار سريع لتذاكر اليوم الواحد، جلسات InBody، والساونا للزوار غير المشتركين' : 'Quick walk-in daily passes, standalone InBody & Spa tickets'}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Issue Form */}
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <span>{lang === 'ar' ? 'إصدار تذكرة فورية' : 'Issue Instant Pass'}</span>
          </h3>

          {/* Quick Service Presets */}
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setForm({ ...form, service_type: p.label, unit_price: p.price })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  form.service_type === p.label
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {p.label} ({p.price})
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="pro-label">{lang === 'ar' ? 'اسم الزائر *' : 'Guest Name *'}</label>
              <input className="pro-input" required value={form.guest_name} onChange={(e) => setForm({ ...form, guest_name: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'رقم الهاتف' : 'Phone'}</label>
              <input className="pro-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'نوع الخدمة' : 'Service Type'}</label>
              <input className="pro-input" required value={form.service_type} onChange={(e) => setForm({ ...form, service_type: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="pro-label">{lang === 'ar' ? 'السعر' : 'Unit Price'}</label>
                <input type="number" className="pro-input font-mono-num" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })} />
              </div>
              <div>
                <label className="pro-label">{lang === 'ar' ? 'العدد' : 'Qty'}</label>
                <input type="number" min={1} className="pro-input font-mono-num" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
              </div>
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
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-300">{lang === 'ar' ? 'الإجمالي' : 'Total'}</span>
              <span className="text-xl font-black font-mono-num text-emerald-400">
                {(form.unit_price * form.quantity).toLocaleString()} {currencyLabel}
              </span>
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer">
              <Ticket className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إصدار وطباعة التذكرة' : 'Issue & Print Ticket'}</span>
            </button>
          </form>
        </div>

        {/* Recent Passes Table */}
        <div className="lg:col-span-2 glass-card rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 font-bold">
            {lang === 'ar' ? 'سجل التذاكر الصادرة' : 'Recent Day Passes'} ({passes.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 text-xs bg-white/[0.02]">
                  <th className="py-3 px-4 text-start">#</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الزائر' : 'Guest'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الخدمة' : 'Service'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'المبلغ' : 'Total'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'التوقيت' : 'Time'}</th>
                  <th className="py-3 px-4 text-end">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {passes.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4 font-mono-num text-slate-400">#{p.id}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold">{p.guest_name}</div>
                      <div className="text-xs text-slate-400 font-mono-num">{p.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">{p.service_type} (×{p.quantity})</td>
                    <td className="py-3 px-4 font-mono-num font-bold text-emerald-400">{p.total_price} {currencyLabel}</td>
                    <td className="py-3 px-4 font-mono-num text-xs text-slate-400">{p.created_at?.slice(0, 16)}</td>
                    <td className="py-3 px-4 text-end">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() =>
                            printThermalReceipt({
                              gymName: gymDisplayName,
                              gymPhone: settings.gym_phone,
                              gymAddress: settings.gym_address,
                              footer: settings.receipt_footer,
                              currency: currencyLabel,
                              title: 'تذكرة دخول',
                              receiptNo: `DP-${p.id}`,
                              customerName: p.guest_name,
                              paymentMethod: p.payment_method,
                              handledBy: p.handled_by,
                              items: [{ label: p.service_type, qty: p.quantity, price: p.total_price }],
                              total: p.total_price,
                            })
                          }
                          className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={async () => { await api.del(`/api/daypasses/${p.id}`); load(); }}
                          className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
