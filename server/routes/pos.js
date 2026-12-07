import express from 'express';
import { all, get, run, recordFinancialTransaction } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Get all products + recent POS sales
router.get('/products', requireAuth, (req, res) => {
  const products = all('SELECT * FROM products ORDER BY active DESC, category ASC, name ASC');
  res.json(products);
});

router.post('/products', requireAuth, (req, res) => {
  const { barcode, name, category = 'Supplements', buy_price = 0, sell_price = 0, stock = 0, min_stock = 5, expiry_date = '' } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Product name is required' });
  const code = (barcode && String(barcode).trim()) || String(88000 + Math.floor(Math.random() * 90000));

  const dup = get('SELECT id FROM products WHERE barcode = ?', [code]);
  if (dup) return res.status(409).json({ error: 'Barcode already exists' });

  const result = run(
    'INSERT INTO products (barcode, name, category, buy_price, sell_price, stock, min_stock, expiry_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [code, name.trim(), category, Number(buy_price), Number(sell_price), Number(stock), Number(min_stock), expiry_date]
  );
  res.status(201).json(get('SELECT * FROM products WHERE id = ?', [result.lastInsertRowid]));
});

router.put('/products/:id', requireAuth, (req, res) => {
  const p = get('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (!p) return res.status(404).json({ error: 'Product not found' });

  const {
    name = p.name,
    category = p.category,
    buy_price = p.buy_price,
    sell_price = p.sell_price,
    stock = p.stock,
    min_stock = p.min_stock,
    expiry_date = p.expiry_date,
    active = p.active,
  } = req.body;

  run(
    'UPDATE products SET name=?, category=?, buy_price=?, sell_price=?, stock=?, min_stock=?, expiry_date=?, active=? WHERE id=?',
    [name, category, Number(buy_price), Number(sell_price), Number(stock), Number(min_stock), expiry_date, active ? 1 : 0, p.id]
  );
  res.json(get('SELECT * FROM products WHERE id = ?', [p.id]));
});

router.delete('/products/:id', requireAuth, (req, res) => {
  run('DELETE FROM products WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

// Recent POS Sales
router.get('/sales', requireAuth, (req, res) => {
  const sales = all('SELECT * FROM pos_sales ORDER BY id DESC LIMIT 100');
  res.json(sales);
});

// Checkout POS Cart
router.post('/checkout', requireAuth, (req, res) => {
  const { items = [], member_id = null, customer_name = 'عميل كاش (Walk-in)', discount = 0, payment_method = 'cash' } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  let subtotal = 0;
  let totalCost = 0;
  const resolvedItems = [];

  for (const item of items) {
    const product = get('SELECT * FROM products WHERE id = ?', [item.product_id]);
    if (!product) return res.status(404).json({ error: `Product #${item.product_id} not found` });
    const qty = Math.max(1, Number(item.quantity));
    if (product.stock < qty) {
      return res.status(400).json({ error: `الكمية غير متوفرة للمنتج: ${product.name} (المتاح ${product.stock})` });
    }
    const lineTotal = product.sell_price * qty;
    subtotal += lineTotal;
    totalCost += product.buy_price * qty;
    resolvedItems.push({ product, qty, lineTotal });
  }

  const disc = Math.max(0, Number(discount || 0));
  const total = Math.max(0, subtotal - disc);
  const profit = total - totalCost;
  const receiptNo = `POS-${Date.now().toString().slice(-6)}`;

  let resolvedCustomer = customer_name;
  if (member_id) {
    const m = get('SELECT full_name FROM members WHERE id = ?', [member_id]);
    if (m) resolvedCustomer = m.full_name;
  }

  const tx = recordFinancialTransaction({
    txType: 'income',
    category: 'pos',
    description: `فاتورة مبيعات ${receiptNo} — ${resolvedCustomer} (${resolvedItems.length} صنف)`,
    amount: total,
    paymentMethod: payment_method,
    referenceId: receiptNo,
    handledBy: req.user.full_name,
  });

  const saleRes = run(
    `INSERT INTO pos_sales (receipt_no, member_id, customer_name, subtotal, discount, total, profit, payment_method, handled_by, shift_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [receiptNo, member_id || null, resolvedCustomer, subtotal, disc, total, profit, payment_method, req.user.full_name, tx?.shiftId || null]
  );

  const saleId = saleRes.lastInsertRowid;

  for (const { product, qty, lineTotal } of resolvedItems) {
    run(
      `INSERT INTO pos_sale_items (sale_id, product_id, product_name, quantity, unit_price, cost_price, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [saleId, product.id, product.name, qty, product.sell_price, product.buy_price, lineTotal]
    );
    run('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, product.id]);
  }

  const sale = get('SELECT * FROM pos_sales WHERE id = ?', [saleId]);
  const saleItems = all('SELECT * FROM pos_sale_items WHERE sale_id = ?', [saleId]);

  res.status(201).json({ sale, items: saleItems });
});

export default router;
