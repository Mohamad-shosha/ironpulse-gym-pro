import express from 'express';
import { all, get, run } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const { member_id } = req.query;
  let sql = `
    SELECT r.*, m.full_name as member_name, m.member_code, m.phone as member_phone
    FROM inbody_records r
    JOIN members m ON m.id = r.member_id
  `;
  const params = [];
  if (member_id) {
    sql += ' WHERE r.member_id = ?';
    params.push(member_id);
  }
  sql += ' ORDER BY r.record_date DESC, r.id DESC';
  res.json(all(sql, params));
});

router.post('/', requireAuth, (req, res) => {
  const {
    member_id,
    record_date = new Date().toISOString().slice(0, 10),
    weight_kg = 0,
    height_cm = 0,
    body_fat_pct = 0,
    muscle_mass_kg = 0,
    water_pct = 0,
    chest_cm = 0,
    waist_cm = 0,
    hips_cm = 0,
    arms_cm = 0,
    thighs_cm = 0,
    diet_type = '',
    breakfast = '',
    snack_1 = '',
    lunch = '',
    pre_workout = '',
    post_workout = '',
    dinner = '',
    before_sleep = '',
    forbidden_foods = '',
    notes = '',
  } = req.body;

  if (!member_id) return res.status(400).json({ error: 'Member is required' });

  const w = Number(weight_kg) || 0;
  const h = Number(height_cm) || 0;
  const bmi = w > 0 && h > 0 ? Number((w / ((h / 100) * (h / 100))).toFixed(1)) : 0;

  const result = run(
    `INSERT INTO inbody_records (
      member_id, record_date, weight_kg, height_cm, bmi, body_fat_pct, muscle_mass_kg, water_pct,
      chest_cm, waist_cm, hips_cm, arms_cm, thighs_cm,
      diet_type, breakfast, snack_1, lunch, pre_workout, post_workout, dinner, before_sleep, forbidden_foods, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      member_id, record_date, w, h, bmi, Number(body_fat_pct), Number(muscle_mass_kg), Number(water_pct),
      Number(chest_cm), Number(waist_cm), Number(hips_cm), Number(arms_cm), Number(thighs_cm),
      diet_type, breakfast, snack_1, lunch, pre_workout, post_workout, dinner, before_sleep, forbidden_foods, notes, req.user.full_name,
    ]
  );

  res.status(201).json(get('SELECT * FROM inbody_records WHERE id = ?', [result.lastInsertRowid]));
});

router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM inbody_records WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
