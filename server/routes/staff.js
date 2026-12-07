import express from 'express';
import { all, get, run, recordFinancialTransaction } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const monthPrefix = new Date().toISOString().slice(0, 7);
  const staff = all(
    `SELECT s.*,
      (SELECT COALESCE(SUM(coach_commission), 0) FROM pt_packages p WHERE p.coach_id = s.id) as pt_commission_total,
      (SELECT COALESCE(SUM(amount), 0) FROM staff_transactions t WHERE t.staff_id = s.id AND t.tx_type = 'advance' AND substr(t.created_at, 1, 7) = ?) as month_advances,
      (SELECT COALESCE(SUM(amount), 0) FROM staff_transactions t WHERE t.staff_id = s.id AND t.tx_type = 'bonus' AND substr(t.created_at, 1, 7) = ?) as month_bonuses,
      (SELECT COALESCE(SUM(amount), 0) FROM staff_transactions t WHERE t.staff_id = s.id AND t.tx_type = 'deduction' AND substr(t.created_at, 1, 7) = ?) as month_deductions,
      (SELECT COUNT(*) FROM staff_attendance a WHERE a.staff_id = s.id AND substr(a.work_date, 1, 7) = ?) as days_attended
     FROM staff s
     ORDER BY s.active DESC, s.is_coach DESC, s.id ASC`,
    [monthPrefix, monthPrefix, monthPrefix, monthPrefix]
  );

  const today = new Date().toISOString().slice(0, 10);
  const todayAttendance = all(
    `SELECT a.*, s.full_name, s.role_title, s.barcode
     FROM staff_attendance a JOIN staff s ON s.id = a.staff_id
     WHERE a.work_date = ? ORDER BY a.id DESC`,
    [today]
  );

  const recentTransactions = all(
    `SELECT t.*, s.full_name as staff_name
     FROM staff_transactions t JOIN staff s ON s.id = t.staff_id
     ORDER BY t.id DESC LIMIT 40`
  );

  res.json({ staff, todayAttendance, recentTransactions });
});

router.post('/', requireAuth, (req, res) => {
  const {
    barcode,
    full_name,
    role_title = 'Coach',
    is_coach = 1,
    phone = '',
    age = 25,
    base_salary = 5000,
    pt_commission_pct = 40,
    sales_target = 0,
    shift_hours = 8,
    notes = '',
  } = req.body;

  if (!full_name?.trim()) return res.status(400).json({ error: 'Staff name is required' });
  const code = (barcode && String(barcode).trim()) || `STF-${Math.floor(100 + Math.random() * 900)}`;

  const result = run(
    `INSERT INTO staff (barcode, full_name, role_title, is_coach, phone, age, base_salary, pt_commission_pct, sales_target, shift_hours, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [code, full_name.trim(), role_title, is_coach ? 1 : 0, phone, Number(age), Number(base_salary), Number(pt_commission_pct), Number(sales_target), Number(shift_hours), notes]
  );
  res.status(201).json(get('SELECT * FROM staff WHERE id = ?', [result.lastInsertRowid]));
});

router.put('/:id', requireAuth, (req, res) => {
  const s = get('SELECT * FROM staff WHERE id = ?', [req.params.id]);
  if (!s) return res.status(404).json({ error: 'Staff member not found' });

  run(
    `UPDATE staff SET full_name=?, role_title=?, is_coach=?, phone=?, age=?, base_salary=?, pt_commission_pct=?, sales_target=?, shift_hours=?, active=?, notes=? WHERE id=?`,
    [
      req.body.full_name ?? s.full_name,
      req.body.role_title ?? s.role_title,
      req.body.is_coach !== undefined ? (req.body.is_coach ? 1 : 0) : s.is_coach,
      req.body.phone ?? s.phone,
      Number(req.body.age ?? s.age),
      Number(req.body.base_salary ?? s.base_salary),
      Number(req.body.pt_commission_pct ?? s.pt_commission_pct),
      Number(req.body.sales_target ?? s.sales_target),
      Number(req.body.shift_hours ?? s.shift_hours),
      req.body.active !== undefined ? (req.body.active ? 1 : 0) : s.active,
      req.body.notes ?? s.notes,
      s.id,
    ]
  );
  res.json(get('SELECT * FROM staff WHERE id = ?', [s.id]));
});

// Record Advance / Bonus / Deduction / Salary Payout
router.post('/:id/transaction', requireAuth, (req, res) => {
  const s = get('SELECT * FROM staff WHERE id = ?', [req.params.id]);
  if (!s) return res.status(404).json({ error: 'Staff member not found' });

  const { tx_type = 'advance', amount, note = '', payment_method = 'cash' } = req.body;
  const amt = Number(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'Valid amount required' });

  run(
    'INSERT INTO staff_transactions (staff_id, tx_type, amount, note, handled_by) VALUES (?, ?, ?, ?, ?)',
    [s.id, tx_type, amt, note, req.user.full_name]
  );

  // Advances & Salary Payouts are expenses from gym treasury
  if (tx_type === 'advance' || tx_type === 'salary_payout') {
    const label = tx_type === 'advance' ? 'سلفة موظف' : 'صرف راتب';
    recordFinancialTransaction({
      txType: 'expense',
      category: 'salaries',
      description: `${label}: ${s.full_name} ${note ? `— ${note}` : ''}`,
      amount: amt,
      paymentMethod: payment_method,
      referenceId: s.barcode,
      handledBy: req.user.full_name,
    });
  }

  res.status(201).json({ success: true });
});

// Manual Check-in / Check-out toggle
router.post('/:id/attendance', requireAuth, (req, res) => {
  const s = get('SELECT * FROM staff WHERE id = ?', [req.params.id]);
  if (!s) return res.status(404).json({ error: 'Staff not found' });

  const today = new Date().toISOString().slice(0, 10);
  const nowTime = new Date().toTimeString().slice(0, 5);
  const openLog = get(
    "SELECT * FROM staff_attendance WHERE staff_id = ? AND work_date = ? AND check_out = '' ORDER BY id DESC LIMIT 1",
    [s.id, today]
  );

  if (openLog) {
    const [inH, inM] = openLog.check_in.split(':').map(Number);
    const [outH, outM] = nowTime.split(':').map(Number);
    const hours = Math.max(0.1, Number((((outH * 60 + outM) - (inH * 60 + inM)) / 60).toFixed(2)));
    run('UPDATE staff_attendance SET check_out = ?, hours_worked = ? WHERE id = ?', [nowTime, hours, openLog.id]);
    return res.json({ action: 'check_out', hours });
  } else {
    run('INSERT INTO staff_attendance (staff_id, work_date, check_in) VALUES (?, ?, ?)', [s.id, today, nowTime]);
    return res.json({ action: 'check_in' });
  }
});

router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM staff WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
