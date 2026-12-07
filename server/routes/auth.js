import express from 'express';
import bcrypt from 'bcryptjs';
import { all, get, run } from '../db/database.js';
import { requireAuth, requireRole, signToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  const user = get('SELECT * FROM users WHERE username = ? AND active = 1', [username.trim()]);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      phone: user.phone,
    },
  });
});

router.get('/me', requireAuth, (req, res) => {
  const user = get('SELECT id, username, full_name, role, phone, active, created_at FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.get('/users', requireAuth, requireRole('admin', 'manager'), (req, res) => {
  const users = all('SELECT id, username, full_name, role, phone, active, created_at FROM users ORDER BY id ASC');
  res.json(users);
});

router.post('/users', requireAuth, requireRole('admin'), (req, res) => {
  const { username, password, full_name, role = 'receptionist', phone = '' } = req.body;
  if (!username || !password || !full_name) {
    return res.status(400).json({ error: 'Username, password and full name are required' });
  }
  const exists = get('SELECT id FROM users WHERE username = ?', [username.trim()]);
  if (exists) return res.status(409).json({ error: 'Username already exists' });

  const hash = bcrypt.hashSync(password, 10);
  const result = run(
    'INSERT INTO users (username, password_hash, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
    [username.trim(), hash, full_name.trim(), role, phone]
  );
  res.status(201).json({ id: result.lastInsertRowid, username, full_name, role, phone });
});

router.put('/users/:id', requireAuth, requireRole('admin'), (req, res) => {
  const { full_name, role, phone, active, password } = req.body;
  const target = get('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!target) return res.status(404).json({ error: 'User not found' });

  const nextHash = password && password.length >= 4 ? bcrypt.hashSync(password, 10) : target.password_hash;
  run(
    'UPDATE users SET full_name = ?, role = ?, phone = ?, active = ?, password_hash = ? WHERE id = ?',
    [
      full_name ?? target.full_name,
      role ?? target.role,
      phone ?? target.phone,
      active !== undefined ? (active ? 1 : 0) : target.active,
      nextHash,
      req.params.id,
    ]
  );
  res.json({ success: true });
});

router.delete('/users/:id', requireAuth, requireRole('admin'), (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own active account' });
  }
  run('DELETE FROM users WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

export default router;
