import express from 'express';
import { all, get, run, recordFinancialTransaction } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const rows = all('SELECT * FROM day_passes ORDER BY id DESC LIMIT 200');
  res.json(rows);
});

router.post('/', requireAuth, (req, res) => {
  const {
    guest_name,
    phone = '',
    service_type = 'تذكرة دخول يوم واحد — جيم',
    quantity = 1,
    unit_price = 150,
    payment_method = 'cash',
  } = req.body;

  if (!guest_name?.trim()) return res.status(400).json({ error: 'Guest name is required' });
  const qty = Math.max(1, Number(quantity));
  const price = Math.max(0, Number(unit_price));
  const total = qty * price;

  const tx = recordFinancialTransaction({
    txType: 'income',
    category: 'day_pass',
    description: `${service_type} (${qty}x) — ${guest_name}`,
    amount: total,
    paymentMethod: payment_method,
    handledBy: req.user.full_name,
  });

  const result = run(
    `INSERT INTO day_passes (guest_name, phone, service_type, quantity, unit_price, total_price, payment_method, handled_by, shift_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [guest_name.trim(), phone.trim(), service_type, qty, price, total, payment_method, req.user.full_name, tx?.shiftId || null]
  );

  res.status(201).json(get('SELECT * FROM day_passes WHERE id = ?', [result.lastInsertRowid]));
});

router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM day_passes WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
