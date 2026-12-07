import express from 'express';
import { all, get, run, recordFinancialTransaction } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const packages = all(
    `SELECT p.*, m.full_name as member_name, m.member_code, m.phone as member_phone,
            s.full_name as coach_name, s.pt_commission_pct
     FROM pt_packages p
     JOIN members m ON m.id = p.member_id
     JOIN staff s ON s.id = p.coach_id
     ORDER BY p.id DESC`
  );

  const coachSummary = all(
    `SELECT s.id, s.full_name, s.pt_commission_pct,
            COUNT(p.id) as packages_count,
            COALESCE(SUM(p.total_fee), 0) as total_revenue,
            COALESCE(SUM(p.coach_commission), 0) as total_commission,
            COALESCE(SUM(p.sessions_used), 0) as sessions_delivered
     FROM staff s
     LEFT JOIN pt_packages p ON p.coach_id = s.id
     WHERE s.is_coach = 1
     GROUP BY s.id`
  );

  res.json({ packages, coachSummary });
});

router.post('/', requireAuth, (req, res) => {
  const { member_id, coach_id, sessions_total = 12, total_fee = 2500, paid_amount, payment_method = 'cash', notes = '' } = req.body;
  const member = get('SELECT * FROM members WHERE id = ?', [member_id]);
  const coach = get('SELECT * FROM staff WHERE id = ?', [coach_id]);
  if (!member || !coach) return res.status(400).json({ error: 'Valid member and coach are required' });

  const fee = Number(total_fee);
  const paid = paid_amount !== undefined && paid_amount !== '' ? Number(paid_amount) : fee;
  const commission = Number(((fee * (coach.pt_commission_pct || 40)) / 100).toFixed(2));
  const today = new Date().toISOString().slice(0, 10);
  const end = new Date();
  end.setDate(end.getDate() + 60);

  const result = run(
    `INSERT INTO pt_packages (member_id, coach_id, sessions_total, sessions_used, total_fee, paid_amount, coach_commission, start_date, end_date, notes)
     VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
    [member.id, coach.id, Number(sessions_total), fee, paid, commission, today, end.toISOString().slice(0, 10), notes]
  );

  if (paid > 0) {
    recordFinancialTransaction({
      txType: 'income',
      category: 'pt',
      description: `تدريب شخصي PT (${sessions_total} حصة): ${member.full_name} مع ${coach.full_name}`,
      amount: paid,
      paymentMethod: payment_method,
      referenceId: member.member_code,
      handledBy: req.user.full_name,
    });
  }

  res.status(201).json(get('SELECT * FROM pt_packages WHERE id = ?', [result.lastInsertRowid]));
});

// Deduct 1 PT session
router.post('/:id/session', requireAuth, (req, res) => {
  const pkg = get(
    `SELECT p.*, m.full_name as member_name, m.member_code, s.full_name as coach_name
     FROM pt_packages p JOIN members m ON m.id = p.member_id JOIN staff s ON s.id = p.coach_id
     WHERE p.id = ?`,
    [req.params.id]
  );
  if (!pkg) return res.status(404).json({ error: 'PT package not found' });
  if (pkg.sessions_used >= pkg.sessions_total) {
    return res.status(400).json({ error: 'All PT sessions have been completed' });
  }

  const nextUsed = pkg.sessions_used + 1;
  const nextStatus = nextUsed >= pkg.sessions_total ? 'completed' : 'active';
  run('UPDATE pt_packages SET sessions_used = ?, status = ? WHERE id = ?', [nextUsed, nextStatus, pkg.id]);

  run(
    `INSERT INTO attendance (member_id, member_code, member_name, checkin_type, status, note, checked_in_by)
     VALUES (?, ?, ?, 'pt', 'allowed', ?, ?)`,
    [pkg.member_id, pkg.member_code, pkg.member_name, `حصة PT (${nextUsed}/${pkg.sessions_total}) — ${pkg.coach_name}`, req.user.full_name]
  );

  res.json(get('SELECT * FROM pt_packages WHERE id = ?', [pkg.id]));
});

router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM pt_packages WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
