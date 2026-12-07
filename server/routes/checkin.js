import express from 'express';
import { all, get, run, syncMemberStatuses } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Get today's or date-filtered attendance log
router.get('/', requireAuth, (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const rows = all(
    'SELECT * FROM attendance WHERE substr(created_at, 1, 10) = ? ORDER BY id DESC',
    [date]
  );
  res.json(rows);
});

// Barcode / Code / Phone / Name Check-In
router.post('/scan', requireAuth, (req, res) => {
  syncMemberStatuses();
  const { query = '', checkin_type = 'gym' } = req.body;
  const q = String(query).trim();
  if (!q) return res.status(400).json({ error: 'Barcode, code, or phone is required' });

  // First check if this is a staff barcode!
  const staffMember = get('SELECT * FROM staff WHERE barcode = ? AND active = 1', [q]);
  if (staffMember) {
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const openLog = get(
      "SELECT * FROM staff_attendance WHERE staff_id = ? AND work_date = ? AND check_out = '' ORDER BY id DESC LIMIT 1",
      [staffMember.id, today]
    );
    if (openLog) {
      const [inH, inM] = openLog.check_in.split(':').map(Number);
      const [outH, outM] = nowTime.split(':').map(Number);
      const hours = Math.max(0.1, Number((((outH * 60 + outM) - (inH * 60 + inM)) / 60).toFixed(2)));
      run('UPDATE staff_attendance SET check_out = ?, hours_worked = ? WHERE id = ?', [nowTime, hours, openLog.id]);
      return res.json({
        kind: 'staff',
        action: 'check_out',
        status: 'allowed',
        sound: 'success',
        message: `تم تسجيل انصراف الموظف: ${staffMember.full_name} (${hours} ساعة)`,
        staff: staffMember,
      });
    } else {
      run('INSERT INTO staff_attendance (staff_id, work_date, check_in) VALUES (?, ?, ?)', [staffMember.id, today, nowTime]);
      return res.json({
        kind: 'staff',
        action: 'check_in',
        status: 'allowed',
        sound: 'success',
        message: `تم تسجيل حضور الموظف: ${staffMember.full_name}`,
        staff: staffMember,
      });
    }
  }

  // Otherwise lookup member by exact code, exact phone, or name match
  let member = get('SELECT * FROM members WHERE member_code = ? OR phone = ?', [q, q]);
  if (!member) {
    member = get('SELECT * FROM members WHERE full_name LIKE ? ORDER BY id DESC LIMIT 1', [`%${q}%`]);
  }

  if (!member) {
    return res.json({
      kind: 'member',
      status: 'denied',
      sound: 'error',
      message: 'العضو غير مسجل في النظام — تأكد من الباركود أو الرقم',
      member: null,
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const daysLeft = member.end_date
    ? Math.ceil((new Date(member.end_date) - new Date(today)) / (1000 * 60 * 60 * 24))
    : 0;

  let status = 'allowed';
  let sound = 'success';
  let message = `أهلاً بك ${member.full_name}! تمرين موفق`;

  if (member.status === 'frozen') {
    status = 'denied';
    sound = 'error';
    message = `الاشتراك مجمد حالياً حتى ${member.freeze_end}`;
  } else if (member.status === 'expired' || daysLeft < 0) {
    status = 'denied';
    sound = 'error';
    message = `الاشتراك منتهي منذ ${Math.abs(daysLeft)} يوم (${member.end_date})`;
  } else if (member.sessions_total > 0 && member.sessions_used >= member.sessions_total) {
    status = 'denied';
    sound = 'error';
    message = `انتهى رصيد التمرينات (${member.sessions_used}/${member.sessions_total})`;
  } else {
    // Allowed — check for warnings (expiring soon or balance due)
    const warnings = [];
    if (daysLeft <= 5) {
      warnings.push(`باقي ${daysLeft} أيام على انتهاء الاشتراك`);
    }
    if (member.balance_due > 0) {
      warnings.push(`متبقي قسط ${member.balance_due}`);
    }
    if (member.sessions_total > 0 && member.sessions_total - member.sessions_used <= 2) {
      warnings.push(`باقي ${member.sessions_total - member.sessions_used - 1} تمرينة`);
    }
    if (warnings.length > 0) {
      status = 'warning';
      sound = 'warning';
      message = warnings.join(' • ');
    }

    // Increment sessions used if allowed
    run('UPDATE members SET sessions_used = sessions_used + 1 WHERE id = ?', [member.id]);
    member.sessions_used += 1;
  }

  run(
    `INSERT INTO attendance (member_id, member_code, member_name, checkin_type, status, note, checked_in_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [member.id, member.member_code, member.full_name, checkin_type, status, message, req.user.full_name]
  );

  res.json({
    kind: 'member',
    status,
    sound,
    message,
    daysLeft,
    member,
  });
});

export default router;
