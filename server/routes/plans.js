import express from 'express';
import { all, get, run } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const plans = all('SELECT * FROM plans ORDER BY active DESC, price ASC');
  res.json(plans);
});

router.post('/', requireAuth, (req, res) => {
  const {
    name,
    name_en = '',
    category = 'Gym',
    duration_days = 30,
    sessions_limit = 0,
    price = 0,
    invitations_count = 0,
    inbody_count = 0,
    steam_count = 0,
    freeze_days_allowed = 7,
    color = '#10B981',
  } = req.body;

  if (!name) return res.status(400).json({ error: 'Plan name is required' });

  const result = run(
    `INSERT INTO plans (name, name_en, category, duration_days, sessions_limit, price, invitations_count, inbody_count, steam_count, freeze_days_allowed, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, name_en, category, Number(duration_days), Number(sessions_limit), Number(price), Number(invitations_count), Number(inbody_count), Number(steam_count), Number(freeze_days_allowed), color]
  );

  const created = get('SELECT * FROM plans WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json(created);
});

router.put('/:id', requireAuth, (req, res) => {
  const existing = get('SELECT * FROM plans WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Plan not found' });

  const {
    name = existing.name,
    name_en = existing.name_en,
    category = existing.category,
    duration_days = existing.duration_days,
    sessions_limit = existing.sessions_limit,
    price = existing.price,
    invitations_count = existing.invitations_count,
    inbody_count = existing.inbody_count,
    steam_count = existing.steam_count,
    freeze_days_allowed = existing.freeze_days_allowed,
    color = existing.color,
    active = existing.active,
  } = req.body;

  run(
    `UPDATE plans SET name = ?, name_en = ?, category = ?, duration_days = ?, sessions_limit = ?, price = ?,
     invitations_count = ?, inbody_count = ?, steam_count = ?, freeze_days_allowed = ?, color = ?, active = ?
     WHERE id = ?`,
    [name, name_en, category, Number(duration_days), Number(sessions_limit), Number(price), Number(invitations_count), Number(inbody_count), Number(steam_count), Number(freeze_days_allowed), color, active ? 1 : 0, req.params.id]
  );

  res.json(get('SELECT * FROM plans WHERE id = ?', [req.params.id]));
});

router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM plans WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
