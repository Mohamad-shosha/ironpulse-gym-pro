import express from 'express';
import { all, get, run, recordFinancialTransaction } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Get Financial Summary + Transactions + Shifts
router.get('/', requireAuth, (req, res) => {
  const { from = '', to = '', type = 'all', method = 'all' } = req.query;

  let where = 'WHERE 1=1';
  const params = [];
  if (from) {
    where += ' AND substr(created_at, 1, 10) >= ?';
    params.push(from);
  }
  if (to) {
    where += ' AND substr(created_at, 1, 10) <= ?';
    params.push(to);
  }
  if (type !== 'all') {
    where += ' AND tx_type = ?';
    params.push(type);
  }
  if (method !== 'all') {
    where += ' AND payment_method = ?';
    params.push(method);
  }

  const transactions = all(`SELECT * FROM transactions ${where} ORDER BY id DESC LIMIT 300`, params);

  const summary = {
    totalIncome: 0,
    totalExpense: 0,
    totalRefund: 0,
    netProfit: 0,
    byMethod: { cash: 0, visa: 0, instapay: 0, vodafone_cash: 0 },
  };

  for (const t of transactions) {
    if (t.tx_type === 'income') {
      summary.totalIncome += t.amount;
      summary.byMethod[t.payment_method] = (summary.byMethod[t.payment_method] || 0) + t.amount;
    } else if (t.tx_type === 'expense') {
      summary.totalExpense += t.amount;
    } else if (t.tx_type === 'refund') {
      summary.totalRefund += t.amount;
    }
  }
  summary.netProfit = summary.totalIncome - summary.totalExpense - summary.totalRefund;

  const activeShift = get("SELECT * FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1");
  const shifts = all('SELECT * FROM shifts ORDER BY id DESC LIMIT 30');

  res.json({ summary, transactions, activeShift, shifts });
});

// Add manual income, expense, or refund
router.post('/transaction', requireAuth, (req, res) => {
  const { tx_type = 'expense', category = 'other', description = '', amount, payment_method = 'cash' } = req.body;
  const amt = Number(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'Valid positive amount is required' });
  if (!description.trim()) return res.status(400).json({ error: 'Description is required' });

  const tx = recordFinancialTransaction({
    txType: tx_type,
    category,
    description: description.trim(),
    amount: amt,
    paymentMethod: payment_method,
    handledBy: req.user.full_name,
  });

  res.status(201).json(get('SELECT * FROM transactions WHERE id = ?', [tx.id]));
});

router.delete('/transaction/:id', requireAuth, (req, res) => {
  run('DELETE FROM transactions WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

// Open a new Shift
router.post('/shifts/open', requireAuth, (req, res) => {
  const open = get("SELECT * FROM shifts WHERE status = 'open' LIMIT 1");
  if (open) {
    return res.status(400).json({ error: 'يوجد شيفت مفتوح بالفعل — قم بإغلاقه أولاً' });
  }
  const openingCash = Number(req.body.opening_cash || 0);
  const notes = req.body.notes || '';

  const result = run(
    `INSERT INTO shifts (opened_by, opening_cash, expected_cash, status, notes)
     VALUES (?, ?, ?, 'open', ?)`,
    [req.user.full_name, openingCash, openingCash, notes]
  );
  res.status(201).json(get('SELECT * FROM shifts WHERE id = ?', [result.lastInsertRowid]));
});

// Close active Shift with cash drawer count reconciliation
router.post('/shifts/:id/close', requireAuth, (req, res) => {
  const shift = get("SELECT * FROM shifts WHERE id = ? AND status = 'open'", [req.params.id]);
  if (!shift) return res.status(404).json({ error: 'Open shift not found' });

  const countedCash = Number(req.body.counted_cash ?? shift.expected_cash);
  const variance = Number((countedCash - shift.expected_cash).toFixed(2));
  const notes = req.body.notes ? `${shift.notes} | ${req.body.notes}` : shift.notes;

  run(
    `UPDATE shifts SET status = 'closed', closed_by = ?, closed_at = datetime('now', 'localtime'),
     counted_cash = ?, variance = ?, notes = ? WHERE id = ?`,
    [req.user.full_name, countedCash, variance, notes, shift.id]
  );

  res.json(get('SELECT * FROM shifts WHERE id = ?', [shift.id]));
});

export default router;
