import express from 'express';
import multer from 'multer';
import os from 'os';
import { all, run, exportDatabaseBuffer, reloadDatabaseFromBuffer } from '../db/database.js';
import { importLegacyGymSql } from '../db/legacyImporter.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

function getLocalLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

// Public branding settings (so Login page can display custom gym name & logo!)
router.get('/public', (req, res) => {
  const rows = all('SELECT key, value FROM settings');
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  map.lan_ips = getLocalLanIps();
  res.json(map);
});

router.put('/', requireAuth, requireRole('admin', 'manager'), (req, res) => {
  const entries = Object.entries(req.body || {});
  for (const [key, value] of entries) {
    if (key === 'lan_ips') continue;
    run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [
      key,
      String(value ?? ''),
    ]);
  }
  const rows = all('SELECT key, value FROM settings');
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  map.lan_ips = getLocalLanIps();
  res.json(map);
});

// Download SQLite Database Backup
router.get('/backup', requireAuth, requireRole('admin', 'manager'), (req, res) => {
  const buf = exportDatabaseBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="ironpulse-gym-backup-${stamp}.db"`);
  res.send(buf);
});

// Restore SQLite Database Backup
router.post('/restore', requireAuth, requireRole('admin'), upload.single('database'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Database file is required' });
  try {
    reloadDatabaseFromBuffer(req.file.buffer);
    res.json({ success: true, message: 'Database restored successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Invalid database file' });
  }
});

// Import Legacy MySQL gym.sql Dump (migrates plans, staff, members + barcodes, PT, day passes, finance, attendance)
router.post('/import-legacy-sql', requireAuth, requireRole('admin'), upload.single('sqlfile'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'SQL backup file (.sql) is required' });
  try {
    const sqlText = req.file.buffer.toString('utf-8');
    const summary = importLegacyGymSql(sqlText, { replaceExisting: true });
    res.json({
      success: true,
      summary,
      message: `تم استيراد ${summary.members} مشترك و ${summary.plans} باقة و ${summary.transactions} حركة مالية بنجاح!`,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to parse legacy SQL file' });
  }
});

// Factory Reset Demo Data for Fresh Gym Deployment (keeps Admin account, Branding Settings & optionally Plans)
router.post('/reset-demo', requireAuth, requireRole('admin'), (req, res) => {
  const keepPlans = req.body?.keepPlans !== false;
  const tablesToClear = [
    'attendance',
    'member_freezes',
    'member_payments',
    'invitations',
    'inbody_records',
    'pt_packages',
    'class_enrollments',
    'classes',
    'day_passes',
    'pos_sale_items',
    'pos_sales',
    'products',
    'staff_attendance',
    'staff_transactions',
    'staff',
    'members',
    'transactions',
    'shifts',
    'equipment',
  ];
  if (!keepPlans) tablesToClear.push('plans');

  for (const tbl of tablesToClear) {
    run(`DELETE FROM ${tbl}`);
  }
  run("INSERT OR REPLACE INTO settings (key, value) VALUES ('app_initialized', '1')");
  res.json({ success: true, message: 'All demo data cleared! System is 100% clean for production gym use.' });
});

// Export CSV (Members or Transactions) with UTF-8 BOM for perfect Arabic display in Excel!
router.get('/export/:entity', requireAuth, (req, res) => {
  const { entity } = req.params;
  let rows = [];
  if (entity === 'members') {
    rows = all('SELECT member_code, full_name, phone, gender, plan_name, start_date, end_date, status, total_fee, paid_amount, balance_due FROM members ORDER BY id DESC');
  } else if (entity === 'transactions') {
    rows = all('SELECT id, tx_type, category, description, amount, payment_method, handled_by, created_at FROM transactions ORDER BY id DESC');
  } else if (entity === 'products') {
    rows = all('SELECT barcode, name, category, buy_price, sell_price, stock, expiry_date FROM products ORDER BY id DESC');
  } else {
    return res.status(400).json({ error: 'Unknown export entity' });
  }

  if (rows.length === 0) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    return res.send('\uFEFFNo Data');
  }

  const headers = Object.keys(rows[0]);
  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csvLines = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
  ];

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="ironpulse-${entity}-${stamp}.csv"`);
  res.send('\uFEFF' + csvLines.join('\n'));
});

export default router;
