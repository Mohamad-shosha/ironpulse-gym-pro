import express from 'express';
import { all, get, run, recordFinancialTransaction } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const classes = all(
    `SELECT c.*, s.full_name as coach_name,
      (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.id AND ce.status = 'active') as enrolled_count
     FROM classes c
     LEFT JOIN staff s ON s.id = c.coach_id
     ORDER BY c.id DESC`
  );
  const enrollments = all(
    `SELECT ce.*, c.name as class_name
     FROM class_enrollments ce
     LEFT JOIN classes c ON c.id = ce.class_id
     ORDER BY ce.id DESC`
  );
  res.json({ classes, enrollments });
});

router.post('/', requireAuth, (req, res) => {
  const { name, coach_id = null, schedule_days = 'Sun, Tue, Thu', schedule_time = '19:00', capacity = 20, sessions_count = 12, price = 0, color = '#06B6D4' } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Class name is required' });

  const result = run(
    'INSERT INTO classes (name, coach_id, schedule_days, schedule_time, capacity, sessions_count, price, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [name.trim(), coach_id || null, schedule_days, schedule_time, Number(capacity), Number(sessions_count), Number(price), color]
  );
  res.status(201).json(get('SELECT * FROM classes WHERE id = ?', [result.lastInsertRowid]));
});

router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM classes WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

// Enroll a member or guest in a class
router.post('/:id/enroll', requireAuth, (req, res) => {
  const cls = get('SELECT * FROM classes WHERE id = ?', [req.params.id]);
  if (!cls) return res.status(404).json({ error: 'Class not found' });

  const { member_id = null, member_name, member_code = '', paid_amount, payment_method = 'cash' } = req.body;
  let name = member_name;
  let code = member_code;

  if (member_id) {
    const m = get('SELECT * FROM members WHERE id = ?', [member_id]);
    if (m) {
      name = m.full_name;
      code = m.member_code;
    }
  }
  if (!name?.trim()) return res.status(400).json({ error: 'Member name is required' });

  const paid = paid_amount !== undefined && paid_amount !== '' ? Number(paid_amount) : cls.price;

  const result = run(
    `INSERT INTO class_enrollments (class_id, member_id, member_name, member_code, sessions_total, sessions_used, total_fee, paid_amount)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
    [cls.id, member_id || null, name.trim(), code, cls.sessions_count, cls.price, paid]
  );

  if (paid > 0) {
    recordFinancialTransaction({
      txType: 'income',
      category: 'class',
      description: `اشتراك كلاس ${cls.name} — ${name}`,
      amount: paid,
      paymentMethod: payment_method,
      referenceId: code,
      handledBy: req.user.full_name,
    });
  }

  res.status(201).json(get('SELECT * FROM class_enrollments WHERE id = ?', [result.lastInsertRowid]));
});

// Deduct 1 session from enrollment
router.post('/enrollments/:id/attend', requireAuth, (req, res) => {
  const e = get('SELECT * FROM class_enrollments WHERE id = ?', [req.params.id]);
  if (!e) return res.status(404).json({ error: 'Enrollment not found' });
  if (e.sessions_used >= e.sessions_total) {
    return res.status(400).json({ error: 'All class sessions completed' });
  }
  const nextUsed = e.sessions_used + 1;
  const nextStatus = nextUsed >= e.sessions_total ? 'completed' : 'active';
  run('UPDATE class_enrollments SET sessions_used = ?, status = ? WHERE id = ?', [nextUsed, nextStatus, e.id]);

  run(
    `INSERT INTO attendance (member_id, member_code, member_name, checkin_type, status, note, checked_in_by)
     VALUES (?, ?, ?, 'class', 'allowed', ?, ?)`,
    [e.member_id, e.member_code || 'CLASS', e.member_name, `حضور حصة كلاس (${nextUsed}/${e.sessions_total})`, req.user.full_name]
  );

  res.json(get('SELECT * FROM class_enrollments WHERE id = ?', [e.id]));
});

export default router;
