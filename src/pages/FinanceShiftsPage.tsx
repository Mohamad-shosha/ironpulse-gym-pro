import React, { useEffect, useState } from 'react';
import { Wallet, Plus, Download, Lock, Unlock, ArrowDownLeft, ArrowUpRight, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader, StatCard, StatusBadge } from '../components/UI';

export const FinanceShiftsPage: React.FC = () => {
  const { t, lang, currencyLabel, toast } = useApp();
  const [data, setData] = useState<any>(null);
  const [typeFilter, setTypeFilter] = useState('all');
  const [txOpen, setTxOpen] = useState(false);
  const [shiftModal, setShiftModal] = useState<'none' | 'open' | 'close'>('none');

  const [txForm, setTxForm] = useState({ tx_type: 'expense', category: 'utilities', description: '', amount: '', payment_method: 'cash' });
  const [openingCash, setOpeningCash] = useState('1000');
  const [countedCash, setCountedCash] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');

  const load = () => api.get(`/api/finance?type=${typeFilter}`).then(setData);
  useEffect(() => { load(); }, [typeFilter]);

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/finance/transaction', txForm);
      toast(lang === 'ar' ? 'تم تسجيل القيد المالي بنجاح!' : 'Transaction recorded!', 'success');
      setTxOpen(false);
      setTxForm({ tx_type: 'expense', category: 'utilities', description: '', amount: '', payment_method: 'cash' });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/finance/shifts/open', { opening_cash: Number(openingCash), notes: shiftNotes });
      toast(lang === 'ar' ? 'تم فتح الشيفت بنجاح!' : 'Shift opened!', 'success');
      setShiftModal('none');
      setShiftNotes('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.activeShift) return;
    try {
      const closed = await api.post(`/api/finance/shifts/${data.activeShift.id}/close`, {
        counted_cash: Number(countedCash || data.activeShift.expected_cash),
        notes: shiftNotes,
      });
      toast(
        lang === 'ar'
          ? `تم إغلاق الشيفت! الفرق: ${closed.variance} ${currencyLabel}`
          : `Shift closed! Variance: ${closed.variance} ${currencyLabel}`,
        closed.variance === 0 ? 'success' : 'warning'
      );
      setShiftModal('none');
      setCountedCash('');
      setShiftNotes('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (!data) return <div className="glass-card h-40 rounded-2xl animate-pulse" />;

  const { summary, transactions, activeShift, shifts } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_finance')}
        subtitle={lang === 'ar' ? 'إدارة الشيفتات اليومية، مطابقة الخزينة (كاش / فيزا / إنستا باي)، المصروفات وصافي الربح' : 'Shift cash drawer reconciliation, Cash/Card/Wallet treasury & full P&L ledger'}
        actions={
          <>
            <a
              href={api.downloadUrl('/api/settings/export/transactions')}
              className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-bold flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>{t('exportExcel')}</span>
            </a>
            <button
              onClick={() => setTxOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تسجيل مصروف / إيراد' : 'Add Entry'}</span>
            </button>
          </>
        }
      />

      {/* Active Shift Control Banner */}
      <div className={`glass-card rounded-3xl p-6 border ${activeShift ? 'border-emerald-500/35' : 'border-amber-500/35'}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className={`w-3 h-3 rounded-full ${activeShift ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <h3 className="text-lg font-extrabold">
                {activeShift
                  ? `${lang === 'ar' ? 'الشيفت النشط' : 'Active Shift'} #${activeShift.id} — ${activeShift.opened_by}`
                  : lang === 'ar' ? 'لا يوجد شيفت مفتوح حالياً' : 'No Active Shift Open'}
              </h3>
            </div>
            {activeShift && (
              <div className="mt-3 flex flex-wrap gap-4 text-xs font-mono-num">
                <span className="px-3 py-1.5 rounded-xl bg-white/[0.05]">
                  {lang === 'ar' ? 'عهدة البداية:' : 'Opening:'} <strong>{activeShift.opening_cash}</strong>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                  {lang === 'ar' ? 'كاش وارد:' : 'Cash In:'} <strong>+{activeShift.cash_in}</strong>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-cyan-500/10 text-cyan-400">
                  {lang === 'ar' ? 'فيزا:' : 'Visa:'} <strong>+{activeShift.visa_in}</strong>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-violet-500/10 text-violet-400">
                  {lang === 'ar' ? 'محافظ/إنستاباي:' : 'Wallet:'} <strong>+{activeShift.wallet_in}</strong>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-400">
                  {lang === 'ar' ? 'مصروفات:' : 'Expenses:'} <strong>-{activeShift.expenses_out}</strong>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 font-bold">
                  {lang === 'ar' ? 'المتوقع بالدرج:' : 'Expected Drawer:'} {activeShift.expected_cash} {currencyLabel}
                </span>
              </div>
            )}
          </div>

          {activeShift ? (
            <button
              onClick={() => { setCountedCash(String(activeShift.expected_cash)); setShiftModal('close'); }}
              className="px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تقفيل الشيفت ومطابقة الدرج' : 'Close Shift & Reconcile'}</span>
            </button>
          ) : (
            <button
              onClick={() => setShiftModal('open')}
              className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              <span>{lang === 'ar' ? 'فتح شيفت جديد' : 'Open New Shift'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label={lang === 'ar' ? 'إجمالي الإيرادات' : 'Total Income'} value={`${summary.totalIncome.toLocaleString()} ${currencyLabel}`} icon={<ArrowDownLeft className="w-6 h-6" />} accent="emerald" />
        <StatCard label={lang === 'ar' ? 'إجمالي المصروفات' : 'Total Expenses'} value={`${summary.totalExpense.toLocaleString()} ${currencyLabel}`} icon={<ArrowUpRight className="w-6 h-6" />} accent="rose" />
        <StatCard label={lang === 'ar' ? 'صافي الربح' : 'Net Profit'} value={`${summary.netProfit.toLocaleString()} ${currencyLabel}`} icon={<Wallet className="w-6 h-6" />} accent="violet" />
        <StatCard
          label={lang === 'ar' ? 'توزيع التحصيل' : 'Cash vs Digital'}
          value={`${Math.round(summary.byMethod.cash || 0).toLocaleString()} ${currencyLabel}`}
          subtext={`Visa: ${Math.round(summary.byMethod.visa || 0).toLocaleString()} • InstaPay/Wallet: ${Math.round((summary.byMethod.instapay || 0) + (summary.byMethod.vodafone_cash || 0)).toLocaleString()}`}
          icon={<Wallet className="w-6 h-6" />}
          accent="cyan"
        />
      </div>

      {/* Ledger & Shift History */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 flex-wrap">
            <h3 className="font-bold">{lang === 'ar' ? 'دفتر الخزينة والقيود المالية' : 'Financial Ledger'}</h3>
            <div className="flex gap-1.5">
              {['all', 'income', 'expense', 'refund'].map((tp) => (
                <button
                  key={tp}
                  onClick={() => setTypeFilter(tp)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    typeFilter === tp ? 'bg-emerald-500 text-slate-950' : 'bg-white/[0.05] text-slate-400'
                  }`}
                >
                  {tp === 'all' ? t('all') : tp === 'income' ? (lang === 'ar' ? 'إيرادات' : 'Income') : tp === 'expense' ? (lang === 'ar' ? 'مصروفات' : 'Expenses') : (lang === 'ar' ? 'مرتجعات' : 'Refunds')}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto max-h-[460px]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 text-xs bg-white/[0.02]">
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'البيان' : 'Description'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الطريقة' : 'Method'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'المبلغ' : 'Amount'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th className="py-3 px-4 text-end"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {transactions.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-xs">{tx.description}</div>
                      <div className="text-[11px] text-slate-500">{tx.category} • {tx.handled_by}</div>
                    </td>
                    <td className="py-3 px-4 text-xs uppercase text-slate-400">{tx.payment_method}</td>
                    <td className={`py-3 px-4 font-mono-num font-bold ${tx.tx_type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {tx.tx_type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()} {currencyLabel}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-slate-400">{tx.created_at?.slice(0, 16)}</td>
                    <td className="py-3 px-4 text-end">
                      <button
                        onClick={async () => { if (confirm('Delete entry?')) { await api.del(`/api/finance/transaction/${tx.id}`); load(); } }}
                        className="p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Shifts Log */}
        <div className="glass-card rounded-2xl p-5">
          <h3 className="font-bold mb-4">{lang === 'ar' ? 'سجل الشيفتات السابقة' : 'Shift Reconciliation History'}</h3>
          <div className="space-y-3 max-h-[430px] overflow-y-auto">
            {shifts.map((sh: any) => (
              <div key={sh.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold">#{sh.id} — {sh.opened_by}</span>
                  <StatusBadge status={sh.status} />
                </div>
                <p className="text-slate-400 font-mono-num">{sh.opened_at?.slice(0, 16)}</p>
                <div className="flex justify-between pt-1 border-t border-white/[0.06] font-mono-num">
                  <span>{lang === 'ar' ? 'متوقع:' : 'Exp:'} {sh.expected_cash}</span>
                  {sh.status === 'closed' && (
                    <span className={sh.variance === 0 ? 'text-emerald-400' : 'text-amber-400'}>
                      {lang === 'ar' ? 'فعلي:' : 'Act:'} {sh.counted_cash} ({sh.variance >= 0 ? '+' : ''}{sh.variance})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Transaction Modal */}
      <Modal open={txOpen} onClose={() => setTxOpen(false)} title={lang === 'ar' ? 'تسجيل حركة مالية (مصروف / إيراد)' : 'Record Financial Entry'}>
        <form onSubmit={handleAddTx} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pro-label">{lang === 'ar' ? 'النوع' : 'Type'}</label>
              <select className="pro-input" value={txForm.tx_type} onChange={(e) => setTxForm({ ...txForm, tx_type: e.target.value })}>
                <option value="expense">{lang === 'ar' ? 'مصروف (خارج)' : 'Expense'}</option>
                <option value="income">{lang === 'ar' ? 'إيراد إضافي (داخل)' : 'Extra Income'}</option>
                <option value="refund">{lang === 'ar' ? 'مرتجع لعميل' : 'Refund'}</option>
              </select>
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'البند' : 'Category'}</label>
              <select className="pro-input" value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}>
                <option value="rent">{lang === 'ar' ? 'إيجار' : 'Rent'}</option>
                <option value="utilities">{lang === 'ar' ? 'كهرباء ومياه وإنترنت' : 'Utilities'}</option>
                <option value="maintenance">{lang === 'ar' ? 'صيانة أجهزة' : 'Maintenance'}</option>
                <option value="supplies">{lang === 'ar' ? 'مستلزمات ونظافة' : 'Supplies'}</option>
                <option value="salaries">{lang === 'ar' ? 'رواتب وعمولات' : 'Salaries'}</option>
                <option value="other">{lang === 'ar' ? 'أخرى' : 'Other'}</option>
              </select>
            </div>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الوصف / البيان *' : 'Description *'}</label>
            <input className="pro-input" required value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="pro-label">{lang === 'ar' ? 'المبلغ *' : 'Amount *'}</label>
              <input type="number" required className="pro-input font-mono-num" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'طريقة الدفع' : 'Payment Method'}</label>
              <select className="pro-input" value={txForm.payment_method} onChange={(e) => setTxForm({ ...txForm, payment_method: e.target.value })}>
                <option value="cash">{t('cash')}</option>
                <option value="visa">{t('visa')}</option>
                <option value="instapay">{t('instapay')}</option>
                <option value="vodafone_cash">{t('vodafone_cash')}</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setTxOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>

      {/* Open/Close Shift Modal */}
      <Modal
        open={shiftModal !== 'none'}
        onClose={() => setShiftModal('none')}
        title={shiftModal === 'open' ? (lang === 'ar' ? 'فتح شيفت جديد' : 'Open New Shift') : (lang === 'ar' ? 'تقفيل الشيفت ومطابقة الدرج' : 'Close Shift & Count Cash')}
      >
        {shiftModal === 'open' ? (
          <form onSubmit={handleOpenShift} className="space-y-4">
            <div>
              <label className="pro-label">{lang === 'ar' ? 'عهدة بداية الشيفت (الكاش في الدرج)' : 'Opening Cash Drawer Float'}</label>
              <input type="number" className="pro-input font-mono-num text-lg font-bold" value={openingCash} onChange={(e) => setOpeningCash(e.target.value)} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</label>
              <input className="pro-input" value={shiftNotes} onChange={(e) => setShiftNotes(e.target.value)} />
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm cursor-pointer">
              {lang === 'ar' ? 'فتح الشيفت الآن' : 'Start Shift'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleCloseShift} className="space-y-4">
            <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 text-center">
              <p className="text-xs text-slate-400">{lang === 'ar' ? 'المبلغ المتوقع وجوده كاش في الدرج' : 'Expected Cash in Drawer'}</p>
              <p className="text-3xl font-black font-mono-num text-emerald-400 mt-1">
                {activeShift?.expected_cash?.toLocaleString()} {currencyLabel}
              </p>
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'المبلغ الفعلي المعدود في الدرج *' : 'Actual Counted Cash *'}</label>
              <input type="number" required className="pro-input font-mono-num text-lg font-bold" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} />
            </div>
            <div>
              <label className="pro-label">{lang === 'ar' ? 'ملاحظات التقفيل' : 'Closing Notes'}</label>
              <input className="pro-input" value={shiftNotes} onChange={(e) => setShiftNotes(e.target.value)} />
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-rose-500 text-white font-extrabold text-sm cursor-pointer">
              {lang === 'ar' ? 'تأكيد إغلاق الشيفت' : 'Confirm Close Shift'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};
