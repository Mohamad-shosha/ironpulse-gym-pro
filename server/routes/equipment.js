import express from 'express';
import { all, get, run } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  res.json(all('SELECT * FROM equipment ORDER BY id DESC'));
});

router.post('/', requireAuth, (req, res) => {
  const { name, category = 'Strength', quantity = 1, unit_value = 0, condition = 'excellent', last_service_date = '', next_service_date = '', notes = '' } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Equipment name is required' });

  const result = run(
    'INSERT INTO equipment (name, category, quantity, unit_value, condition, last_service_date, next_service_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [name.trim(), category, Number(quantity), Number(unit_value), condition, last_service_date, next_service_date, notes]
  );
  res.status(201).json(get('SELECT * FROM equipment WHERE id = ?', [result.lastInsertRowid]));
});

router.put('/:id', requireAuth, (req, res) => {
  const eq = get('SELECT * FROM equipment WHERE id = ?', [req.params.id]);
  if (!eq) return res.status(404).json({ error: 'Equipment not found' });

  run(
    'UPDATE equipment SET name=?, category=?, quantity=?, unit_value=?, condition=?, last_service_date=?, next_service_date=?, notes=? WHERE id=?',
    [
      req.body.name ?? eq.name,
      req.body.category ?? eq.category,
      Number(req.body.quantity ?? eq.quantity),
      Number(req.body.unit_value ?? eq.unit_value),
      req.body.condition ?? eq.condition,
      req.body.last_service_date ?? eq.last_service_date,
      req.body.next_service_date ?? eq.next_service_date,
      req.body.notes ?? eq.notes,
      eq.id,
    ]
  );
  res.json(get('SELECT * FROM equipment WHERE id = ?', [eq.id]));
});

router.delete('/:id', requireAuth, (req, res) => {
  run('DELETE FROM equipment WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
