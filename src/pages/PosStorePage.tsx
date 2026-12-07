import React, { useEffect, useState } from 'react';
import { ShoppingBag, Plus, Minus, Trash2, ScanBarcode, PackagePlus, Receipt, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { playSound } from '../services/sound';
import { useApp } from '../context/AppContext';
import { Modal, PageHeader } from '../components/UI';
import { printThermalReceipt } from '../services/printer';

interface CartItem {
  product: any;
  quantity: number;
}

export const PosStorePage: React.FC = () => {
  const { t, lang, currencyLabel, gymDisplayName, settings, user, toast } = useApp();
  const [products, setProducts] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [category, setCategory] = useState('All');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [customerName, setCustomerName] = useState('');
  const [addProdOpen, setAddProdOpen] = useState(false);
  const [prodForm, setProdForm] = useState({ barcode: '', name: '', category: 'Supplements', buy_price: 50, sell_price: 90, stock: 20, min_stock: 5, expiry_date: '' });

  const load = async () => {
    const [p, s] = await Promise.all([api.get('/api/pos/products'), api.get('/api/pos/sales')]);
    setProducts(p);
    setSales(s);
  };

  useEffect(() => { load(); }, []);

  const addToCart = (product: any) => {
    if (product.stock <= 0) {
      playSound('error');
      toast(lang === 'ar' ? 'المنتج نفد من المخزون' : 'Out of stock', 'error');
      return;
    }
    playSound('click');
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((c) => (c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = barcodeInput.trim().toLowerCase();
    if (!q) return;
    const found = products.find((p) => String(p.barcode).toLowerCase() === q || p.name.toLowerCase().includes(q));
    if (found) {
      addToCart(found);
      setBarcodeInput('');
    } else {
      playSound('error');
      toast(lang === 'ar' ? 'المنتج غير موجود' : 'Product not found', 'error');
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + item.product.sell_price * item.quantity, 0);
  const total = Math.max(0, subtotal - discount);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    try {
      const res = await api.post('/api/pos/checkout', {
        items: cart.map((c) => ({ product_id: c.product.id, quantity: c.quantity })),
        customer_name: customerName.trim() || (lang === 'ar' ? 'عميل كاش' : 'Walk-in'),
        discount,
        payment_method: paymentMethod,
      });
      playSound('success');
      toast(lang === 'ar' ? `تمت عملية البيع #${res.sale.receipt_no} بنجاح!` : `Sale #${res.sale.receipt_no} completed!`, 'success');
      printThermalReceipt({
        gymName: gymDisplayName,
        gymPhone: settings.gym_phone,
        gymAddress: settings.gym_address,
        footer: settings.receipt_footer,
        currency: currencyLabel,
        title: lang === 'ar' ? 'فاتورة الكافيه والمكملات' : 'Store & Cafe Receipt',
        receiptNo: res.sale.receipt_no,
        customerName: res.sale.customer_name,
        paymentMethod: res.sale.payment_method,
        handledBy: user?.full_name || 'Cashier',
        items: res.items.map((i: any) => ({ label: i.product_name, qty: i.quantity, price: i.line_total })),
        discount: res.sale.discount,
        total: res.sale.total,
      });
      setCart([]);
      setDiscount(0);
      setCustomerName('');
      load();
    } catch (err: any) {
      playSound('error');
      toast(err.message, 'error');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/pos/products', prodForm);
      toast(lang === 'ar' ? 'تم إضافة المنتج للمخزون' : 'Product added to inventory', 'success');
      setAddProdOpen(false);
      setProdForm({ barcode: '', name: '', category: 'Supplements', buy_price: 50, sell_price: 90, stock: 20, min_stock: 5, expiry_date: '' });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))];
  const filteredProducts = category === 'All' ? products : products.filter((p) => p.category === category);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_pos')}
        subtitle={lang === 'ar' ? 'نقطة بيع سريعة للمكملات الغذائية والمشروبات وإكسسوارات الجيم مع خصم مخزون تلقائي' : 'Fast Supplements & Cafe POS with barcode scanning, automatic stock deduction & profit tracking'}
        actions={
          <button
            onClick={() => setAddProdOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة منتج للمخزون' : 'Add Product'}</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Product Grid */}
        <div className="xl:col-span-2 space-y-4">
          <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <form onSubmit={handleBarcodeSubmit} className="relative flex-1">
              <ScanBarcode className="w-5 h-5 text-emerald-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                className="pro-input ps-11"
                placeholder={lang === 'ar' ? 'امسح باركود المنتج أو ابحث بالاسم واضغط Enter...' : 'Scan product barcode or search by name...'}
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
              />
            </form>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    category === cat ? 'bg-emerald-500 text-slate-950' : 'bg-white/[0.05] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {filteredProducts.map((p) => {
              const low = p.stock <= p.min_stock;
              return (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className="glass-card rounded-2xl p-4 text-start hover:border-emerald-500/50 hover:-translate-y-0.5 transition flex flex-col justify-between cursor-pointer group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-400">
                        {p.category}
                      </span>
                      <span className={`text-[11px] font-mono-num font-bold ${low ? 'text-rose-400' : 'text-slate-400'}`}>
                        {p.stock} {lang === 'ar' ? 'قطعة' : 'in stock'}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm mt-2.5 group-hover:text-emerald-400 transition line-clamp-2">{p.name}</h4>
                    <p className="text-[10px] text-slate-500 font-mono-num mt-1">#{p.barcode}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between">
                    <span className="text-lg font-black font-mono-num text-emerald-400">
                      {p.sell_price} <span className="text-xs">{currencyLabel}</span>
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-slate-950 transition">
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cart & Checkout Panel */}
        <div className="glass-card rounded-2xl p-5 sticky top-20 space-y-4 border border-emerald-500/20">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h3 className="font-extrabold flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
              <span>{lang === 'ar' ? 'سلة المشتريات' : 'Current Sale'} ({cart.length})</span>
            </h3>
            {cart.length > 0 && (
              <button onClick={() => setCart([])} className="text-xs text-rose-400 hover:underline">
                {lang === 'ar' ? 'تفريغ' : 'Clear'}
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="py-10 text-center text-slate-500 text-xs">
                {lang === 'ar' ? 'اضغط على أي منتج أو امسح الباركود لإضافته للفاتورة' : 'Click any product or scan barcode to add'}
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.product.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.04]">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate">{item.product.name}</p>
                    <p className="text-[11px] text-emerald-400 font-mono-num">
                      {item.product.sell_price * item.quantity} {currencyLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        setCart((prev) =>
                          prev
                            .map((c) => (c.product.id === item.product.id ? { ...c, quantity: c.quantity - 1 } : c))
                            .filter((c) => c.quantity > 0)
                        )
                      }
                      className="w-6 h-6 rounded-md bg-white/10 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-mono-num font-bold">{item.quantity}</span>
                    <button
                      onClick={() => addToCart(item.product)}
                      className="w-6 h-6 rounded-md bg-white/10 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setCart((prev) => prev.filter((c) => c.product.id !== item.product.id))}
                      className="p-1 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3 pt-3 border-t border-white/10">
            <input
              className="pro-input"
              placeholder={lang === 'ar' ? 'اسم العميل (اختياري)' : 'Customer Name (Optional)'}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="pro-label">{lang === 'ar' ? 'خصم' : 'Discount'}</label>
                <input type="number" min={0} className="pro-input font-mono-num" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
              </div>
              <div>
                <label className="pro-label">{lang === 'ar' ? 'الدفع' : 'Method'}</label>
                <select className="pro-input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="cash">{t('cash')}</option>
                  <option value="visa">{t('visa')}</option>
                  <option value="instapay">{t('instapay')}</option>
                  <option value="vodafone_cash">{t('vodafone_cash')}</option>
                </select>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <span className="font-bold text-sm">{lang === 'ar' ? 'الإجمالي المطلوب' : 'Total Due'}</span>
              <span className="text-2xl font-black font-mono-num text-emerald-400">
                {total.toLocaleString()} {currencyLabel}
              </span>
            </div>

            <button
              disabled={cart.length === 0}
              onClick={handleCheckout}
              className="w-full py-3.5 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-40 cursor-pointer transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إتمام البيع وطباعة الفاتورة' : 'Complete Sale & Print'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Sales Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 font-bold flex items-center gap-2">
          <Receipt className="w-4 h-4 text-emerald-400" />
          <span>{lang === 'ar' ? 'آخر فواتير المبيعات' : 'Recent POS Invoices'} ({sales.length})</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs bg-white/[0.02]">
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'رقم الفاتورة' : 'Receipt #'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'العميل' : 'Customer'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'صافي الربح' : 'Profit'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الدفع' : 'Method'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'التوقيت' : 'Date'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {sales.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-mono-num font-bold text-cyan-400">{s.receipt_no}</td>
                  <td className="py-3 px-4 font-semibold">{s.customer_name}</td>
                  <td className="py-3 px-4 font-mono-num font-bold text-emerald-400">{s.total} {currencyLabel}</td>
                  <td className="py-3 px-4 font-mono-num text-amber-400">+{s.profit} {currencyLabel}</td>
                  <td className="py-3 px-4 text-xs uppercase">{s.payment_method}</td>
                  <td className="py-3 px-4 font-mono-num text-xs text-slate-400">{s.created_at?.slice(0, 16)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      <Modal open={addProdOpen} onClose={() => setAddProdOpen(false)} title={lang === 'ar' ? 'إضافة منتج جديد للمخزون' : 'Add Store Product'}>
        <form onSubmit={handleCreateProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="pro-label">{lang === 'ar' ? 'اسم المنتج *' : 'Product Name *'}</label>
            <input className="pro-input" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الباركود (اختياري)' : 'Barcode'}</label>
            <input className="pro-input font-mono-num" value={prodForm.barcode} onChange={(e) => setProdForm({ ...prodForm, barcode: e.target.value })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'القسم' : 'Category'}</label>
            <select className="pro-input" value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}>
              <option value="Supplements">Supplements</option>
              <option value="Drinks">Drinks</option>
              <option value="Snacks">Snacks</option>
              <option value="Accessories">Accessories</option>
            </select>
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'الكمية بالمخزون' : 'Stock Qty'}</label>
            <input type="number" className="pro-input font-mono-num" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'سعر الشراء (التكلفة)' : 'Buy Price (Cost)'}</label>
            <input type="number" className="pro-input font-mono-num" value={prodForm.buy_price} onChange={(e) => setProdForm({ ...prodForm, buy_price: Number(e.target.value) })} />
          </div>
          <div>
            <label className="pro-label">{lang === 'ar' ? 'سعر البيع للجمهور' : 'Sell Price'}</label>
            <input type="number" className="pro-input font-mono-num" value={prodForm.sell_price} onChange={(e) => setProdForm({ ...prodForm, sell_price: Number(e.target.value) })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-white/10">
            <button type="button" onClick={() => setAddProdOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-bold">{t('cancel')}</button>
            <button type="submit" className="px-6 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
