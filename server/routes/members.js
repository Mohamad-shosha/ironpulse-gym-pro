import express from 'express';
import { all, get, run, recordFinancialTransaction, syncMemberStatuses } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function addDaysStr(dateStr, days) {
  const d = new Date(dateStr || new Date().toISOString().slice(0, 10));
  d.setDate(d.getDate() + Number(days));
  return d.toISOString().slice(0, 10);
}

function generateMemberCode() {
  const row = get("SELECT MAX(CAST(member_code AS INTEGER)) as maxCode FROM members WHERE member_code GLOB '[0-9]*'");
  const next = (row?.maxCode && row.maxCode >= 1000 ? row.maxCode + 1 : 1001);
  return String(next);
}

// List members with smart filtering
router.get('/', requireAuth, (req, res) => {
  syncMemberStatuses();
  const { search = '', status = 'all' } = req.query;
  const today = new Date().toISOString().slice(0, 10);
  const in7Days = addDaysStr(today, 7);

  let sql = `
    SELECT m.*, s.full_name as coach_name
    FROM members m
    LEFT JOIN staff s ON s.id = m.coach_id
    WHERE 1=1
  `;
  const params = [];

  if (search.trim()) {
    sql += ' AND (m.full_name LIKE ? OR m.member_code LIKE ? OR m.phone LIKE ?)';
    const q = `%${search.trim()}%`;
    params.push(q, q, q);
  }

  if (status === 'active') {
    sql += " AND m.status = 'active'";
  } else if (status === 'frozen') {
    sql += " AND m.status = 'frozen'";
  } else if (status === 'expired') {
    sql += " AND m.status = 'expired'";
  } else if (status === 'expiring') {
    sql += " AND m.status = 'active' AND m.end_date >= ? AND m.end_date <= ?";
    params.push(today, in7Days);
  } else if (status === 'debt') {
    sql += ' AND m.balance_due > 0';
  }

  sql += ' ORDER BY m.id DESC';
  const rows = all(sql, params);
  res.json(rows);
});

// Get full single member profile with payments, freezes, attendance, invitations, inbody
router.get('/:id', requireAuth, (req, res) => {
  syncMemberStatuses();
  const member = get(
    `SELECT m.*, s.full_name as coach_name
     FROM members m LEFT JOIN staff s ON s.id = m.coach_id
     WHERE m.id = ?`,
    [req.params.id]
  );
  if (!member) return res.status(404).json({ error: 'Member not found' });

  const payments = all('SELECT * FROM member_payments WHERE member_id = ? ORDER BY id DESC', [member.id]);
  const freezes = all('SELECT * FROM member_freezes WHERE member_id = ? ORDER BY id DESC', [member.id]);
  const attendance = all('SELECT * FROM attendance WHERE member_id = ? ORDER BY id DESC LIMIT 30', [member.id]);
  const invitations = all('SELECT * FROM invitations WHERE member_id = ? ORDER BY id DESC', [member.id]);
  const inbody = all('SELECT * FROM inbody_records WHERE member_id = ? ORDER BY record_date DESC', [member.id]);
  const ptPackages = all(
    `SELECT p.*, s.full_name as coach_name FROM pt_packages p LEFT JOIN staff s ON s.id = p.coach_id
     WHERE p.member_id = ? ORDER BY p.id DESC`,
    [member.id]
  );

  res.json({ member, payments, freezes, attendance, invitations, inbody, ptPackages });
});

// Create new member + initial subscription
router.post('/', requireAuth, (req, res) => {
  const {
    member_code,
    full_name,
    phone = '',
    email = '',
    gender = 'male',
    birth_date = '',
    address = '',
    job = '',
    emergency_contact = '',
    photo_url = '',
    plan_id,
    start_date,
    paid_amount,
    discount = 0,
    payment_method = 'cash',
    coach_id = null,
    fitness_goal = '',
    health_notes = '',
    notes = '',
  } = req.body;

  if (!full_name?.trim()) {
    return res.status(400).json({ error: 'Member full name is required' });
  }

  const code = (member_code && String(member_code).trim()) || generateMemberCode();
  const duplicate = get('SELECT id FROM members WHERE member_code = ?', [code]);
  if (duplicate) {
    return res.status(409).json({ error: `Member barcode/code ${code} already exists` });
  }

  const plan = plan_id ? get('SELECT * FROM plans WHERE id = ?', [plan_id]) : null;
  const startStr = start_date || new Date().toISOString().slice(0, 10);
  const endStr = plan ? addDaysStr(startStr, plan.duration_days) : addDaysStr(startStr, 30);
  const totalFee = Math.max(0, (plan ? plan.price : 0) - Number(discount || 0));
  const paid = paid_amount !== undefined && paid_amount !== '' ? Number(paid_amount) : totalFee;
  const balanceDue = Math.max(0, totalFee - paid);

  const result = run(
    `INSERT INTO members (
      member_code, full_name, phone, email, gender, birth_date, address, job, emergency_contact, photo_url,
      plan_id, plan_name, start_date, end_date, sessions_total, sessions_used,
      invitations_remaining, inbody_remaining, steam_remaining,
      total_fee, paid_amount, balance_due, status, coach_id, fitness_goal, health_notes, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
    [
      code,
      full_name.trim(),
      phone.trim(),
      email.trim(),
      gender,
      birth_date,
      address,
      job,
      emergency_contact,
      photo_url,
      plan ? plan.id : null,
      plan ? plan.name : 'Custom',
      startStr,
      endStr,
      plan ? plan.sessions_limit : 0,
      plan ? plan.invitations_count : 0,
      plan ? plan.inbody_count : 0,
      plan ? plan.steam_count : 0,
      totalFee,
      paid,
      balanceDue,
      coach_id || null,
      fitness_goal,
      health_notes,
      notes,
      req.user.full_name,
    ]
  );

  const memberId = result.lastInsertRowid;

  if (paid > 0) {
    const tx = recordFinancialTransaction({
      txType: 'income',
      category: 'subscription',
      description: `اشتراك جديد: ${full_name} — ${plan ? plan.name : 'Custom'}`,
      amount: paid,
      paymentMethod: payment_method,
      referenceId: code,
      handledBy: req.user.full_name,
    });
    run(
      `INSERT INTO member_payments (member_id, action_type, plan_name, amount, payment_method, notes, handled_by, shift_id)
       VALUES (?, 'subscription', ?, ?, ?, ?, ?, ?)`,
      [memberId, plan ? plan.name : 'Custom', paid, payment_method, notes, req.user.full_name, tx?.shiftId || null]
    );
  }

  const created = get('SELECT * FROM members WHERE id = ?', [memberId]);
  res.status(201).json(created);
});

// Update member profile info
router.put('/:id', requireAuth, (req, res) => {
  const m = get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Member not found' });

  const fields = [
    'full_name', 'phone', 'email', 'gender', 'birth_date', 'address', 'job',
    'emergency_contact', 'photo_url', 'coach_id', 'fitness_goal', 'health_notes', 'notes',
  ];
  const values = fields.map((f) => (req.body[f] !== undefined ? req.body[f] : m[f]));
  values.push(req.params.id);

  run(
    `UPDATE members SET full_name=?, phone=?, email=?, gender=?, birth_date=?, address=?, job=?,
     emergency_contact=?, photo_url=?, coach_id=?, fitness_goal=?, health_notes=?, notes=? WHERE id=?`,
    values
  );

  res.json(get('SELECT * FROM members WHERE id = ?', [req.params.id]));
});

// Renew or Upgrade Subscription
router.post('/:id/renew', requireAuth, (req, res) => {
  const m = get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Member not found' });

  const { plan_id, start_date, paid_amount, discount = 0, payment_method = 'cash', notes = '', action_type = 'renew' } = req.body;
  const plan = get('SELECT * FROM plans WHERE id = ?', [plan_id]);
  if (!plan) return res.status(400).json({ error: 'Valid plan is required' });

  const today = new Date().toISOString().slice(0, 10);
  const startStr = start_date || (m.status === 'active' && m.end_date > today ? m.end_date : today);
  const endStr = addDaysStr(startStr, plan.duration_days);
  const totalFee = Math.max(0, plan.price - Number(discount || 0));
  const paid = paid_amount !== undefined && paid_amount !== '' ? Number(paid_amount) : totalFee;
  const newBalance = m.balance_due + Math.max(0, totalFee - paid);

  run(
    `UPDATE members SET
      plan_id = ?, plan_name = ?, start_date = ?, end_date = ?,
      sessions_total = ?, sessions_used = 0,
      invitations_remaining = ?, inbody_remaining = ?, steam_remaining = ?,
      total_fee = ?, paid_amount = paid_amount + ?, balance_due = ?,
      status = 'active', freeze_start = '', freeze_end = ''
     WHERE id = ?`,
    [
      plan.id, plan.name, startStr, endStr,
      plan.sessions_limit, plan.invitations_count, plan.inbody_count, plan.steam_count,
      totalFee, paid, newBalance, m.id,
    ]
  );

  if (paid > 0) {
    const tx = recordFinancialTransaction({
      txType: 'income',
      category: 'subscription',
      description: `تجديد/ترقية اشتراك: ${m.full_name} — ${plan.name}`,
      amount: paid,
      paymentMethod: payment_method,
      referenceId: m.member_code,
      handledBy: req.user.full_name,
    });
    run(
      `INSERT INTO member_payments (member_id, action_type, plan_name, amount, payment_method, notes, handled_by, shift_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [m.id, action_type, plan.name, paid, payment_method, notes, req.user.full_name, tx?.shiftId || null]
    );
  }

  res.json(get('SELECT * FROM members WHERE id = ?', [m.id]));
});

// Pay Remaining Balance (Installment)
router.post('/:id/pay-balance', requireAuth, (req, res) => {
  const m = get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Member not found' });

  const { amount, payment_method = 'cash', notes = '' } = req.body;
  const payAmt = Number(amount);
  if (!payAmt || payAmt <= 0) return res.status(400).json({ error: 'Valid payment amount required' });

  const applied = Math.min(payAmt, m.balance_due > 0 ? m.balance_due : payAmt);
  const newBalance = Math.max(0, m.balance_due - applied);

  run('UPDATE members SET paid_amount = paid_amount + ?, balance_due = ? WHERE id = ?', [applied, newBalance, m.id]);

  const tx = recordFinancialTransaction({
    txType: 'income',
    category: 'subscription',
    description: `سداد متبقي اشتراك: ${m.full_name} (${m.member_code})`,
    amount: applied,
    paymentMethod: payment_method,
    referenceId: m.member_code,
    handledBy: req.user.full_name,
  });

  run(
    `INSERT INTO member_payments (member_id, action_type, plan_name, amount, payment_method, notes, handled_by, shift_id)
     VALUES (?, 'installment', ?, ?, ?, ?, ?, ?)`,
    [m.id, m.plan_name, applied, payment_method, notes || 'سداد قسط متبقي', req.user.full_name, tx?.shiftId || null]
  );

  res.json(get('SELECT * FROM members WHERE id = ?', [m.id]));
});

// Freeze Subscription (automatically extends end_date!)
router.post('/:id/freeze', requireAuth, (req, res) => {
  const m = get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Member not found' });

  const { days = 7, fee = 0, payment_method = 'cash', reason = '' } = req.body;
  const freezeDays = Number(days);
  if (!freezeDays || freezeDays < 1) return res.status(400).json({ error: 'Freeze days must be >= 1' });

  const today = new Date().toISOString().slice(0, 10);
  const freezeEnd = addDaysStr(today, freezeDays);
  const newEndDate = addDaysStr(m.end_date || today, freezeDays);

  run(
    `UPDATE members SET status = 'frozen', freeze_start = ?, freeze_end = ?, end_date = ?, freeze_days_used = freeze_days_used + ?
     WHERE id = ?`,
    [today, freezeEnd, newEndDate, freezeDays, m.id]
  );

  run(
    `INSERT INTO member_freezes (member_id, start_date, end_date, days, fee, reason, handled_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [m.id, today, freezeEnd, freezeDays, Number(fee || 0), reason, req.user.full_name]
  );

  if (Number(fee) > 0) {
    const tx = recordFinancialTransaction({
      txType: 'income',
      category: 'subscription',
      description: `رسوم تجميد اشتراك (${freezeDays} يوم): ${m.full_name}`,
      amount: Number(fee),
      paymentMethod: payment_method,
      referenceId: m.member_code,
      handledBy: req.user.full_name,
    });
    run(
      `INSERT INTO member_payments (member_id, action_type, plan_name, amount, payment_method, notes, handled_by, shift_id)
       VALUES (?, 'freeze_fee', ?, ?, ?, ?, ?, ?)`,
      [m.id, m.plan_name, Number(fee), payment_method, `تجميد ${freezeDays} يوم`, req.user.full_name, tx?.shiftId || null]
    );
  }

  res.json(get('SELECT * FROM members WHERE id = ?', [m.id]));
});

// Unfreeze early
router.post('/:id/unfreeze', requireAuth, (req, res) => {
  const m = get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Member not found' });

  run("UPDATE members SET status = 'active', freeze_start = '', freeze_end = '' WHERE id = ?", [m.id]);
  res.json(get('SELECT * FROM members WHERE id = ?', [m.id]));
});

// Use a Guest Invitation
router.post('/:id/invite', requireAuth, (req, res) => {
  const m = get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Member not found' });
  if (m.invitations_remaining <= 0) {
    return res.status(400).json({ error: 'No guest invitations remaining for this member' });
  }

  const { guest_name, guest_phone = '', guest_notes = '' } = req.body;
  if (!guest_name?.trim()) return res.status(400).json({ error: 'Guest name is required' });

  run('UPDATE members SET invitations_remaining = invitations_remaining - 1 WHERE id = ?', [m.id]);
  run(
    'INSERT INTO invitations (member_id, guest_name, guest_phone, guest_notes) VALUES (?, ?, ?, ?)',
    [m.id, guest_name.trim(), guest_phone.trim(), guest_notes]
  );

  res.json(get('SELECT * FROM members WHERE id = ?', [m.id]));
});

// Use InBody or Steam perk credit
router.post('/:id/use-perk', requireAuth, (req, res) => {
  const m = get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!m) return res.status(404).json({ error: 'Member not found' });

  const { perk } = req.body; // 'inbody' | 'steam'
  if (perk === 'inbody') {
    if (m.inbody_remaining <= 0) return res.status(400).json({ error: 'No InBody credits left' });
    run('UPDATE members SET inbody_remaining = inbody_remaining - 1 WHERE id = ?', [m.id]);
  } else if (perk === 'steam') {
    if (m.steam_remaining <= 0) return res.status(400).json({ error: 'No Steam/Spa credits left' });
    run('UPDATE members SET steam_remaining = steam_remaining - 1 WHERE id = ?', [m.id]);
  } else {
    return res.status(400).json({ error: 'Invalid perk type' });
  }

  run(
    `INSERT INTO attendance (member_id, member_code, member_name, checkin_type, status, note, checked_in_by)
     VALUES (?, ?, ?, ?, 'allowed', ?, ?)`,
    [m.id, m.member_code, m.full_name, perk, `استخدام رصيد ${perk.toUpperCase()}`, req.user.full_name]
  );

  res.json(get('SELECT * FROM members WHERE id = ?', [m.id]));
});

// Delete member
router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM members WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
