import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.GYM_DATA_DIR || path.resolve(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'gym.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let SQL = null;
let db = null;
let saveTimer = null;

export function getDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return DATA_DIR;
}

export function getDbPath() {
  getDataDir();
  return DB_PATH;
}

export async function initDatabase() {
  getDataDir();
  if (!SQL) {
    SQL = await initSqlJs();
  }

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schemaSql);
  saveDatabaseSync();
  return db;
}

export function saveDatabaseSync() {
  if (!db) return;
  getDataDir();
  const data = db.export();
  const buffer = Buffer.from(data);
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, DB_PATH);
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      saveDatabaseSync();
    } catch (err) {
      console.error('[DB] Save error:', err);
    }
  }, 50);
}

export function all(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function get(sql, params = []) {
  const rows = all(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function run(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    stmt.step();
  } finally {
    stmt.free();
  }
  const lastInsertRowid = get('SELECT last_insert_rowid() as id')?.id ?? null;
  const changes = db.getRowsModified();
  scheduleSave();
  return { lastInsertRowid, changes };
}

export function exec(sql) {
  db.exec(sql);
  scheduleSave();
}

export function reloadDatabaseFromBuffer(buffer) {
  const newDb = new SQL.Database(buffer);
  // Sanity check that settings table exists
  const check = newDb.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='members'");
  if (!check || check.length === 0) {
    newDb.close();
    throw new Error('Invalid IronPulse database file');
  }
  if (db) db.close();
  db = newDb;
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schemaSql);
  saveDatabaseSync();
}

export function exportDatabaseBuffer() {
  saveDatabaseSync();
  return Buffer.from(db.export());
}

/**
 * Helper: Record a transaction and update currently open shift totals automatically
 */
export function recordFinancialTransaction({
  txType = 'income',
  category = 'other',
  description = '',
  amount = 0,
  paymentMethod = 'cash',
  referenceId = '',
  handledBy = 'System',
}) {
  if (!amount || amount <= 0) return null;

  const openShift = get("SELECT * FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1");
  const shiftId = openShift ? openShift.id : null;

  const result = run(
    `INSERT INTO transactions (tx_type, category, description, amount, payment_method, reference_id, handled_by, shift_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [txType, category, description, amount, paymentMethod, String(referenceId || ''), handledBy, shiftId]
  );

  if (openShift) {
    if (txType === 'income') {
      if (paymentMethod === 'cash') {
        run('UPDATE shifts SET cash_in = cash_in + ?, expected_cash = expected_cash + ? WHERE id = ?', [amount, amount, shiftId]);
      } else if (paymentMethod === 'visa') {
        run('UPDATE shifts SET visa_in = visa_in + ? WHERE id = ?', [amount, shiftId]);
      } else {
        run('UPDATE shifts SET wallet_in = wallet_in + ? WHERE id = ?', [amount, shiftId]);
      }
    } else if (txType === 'expense') {
      run('UPDATE shifts SET expenses_out = expenses_out + ? WHERE id = ?', [amount, shiftId]);
      if (paymentMethod === 'cash') {
        run('UPDATE shifts SET expected_cash = expected_cash - ? WHERE id = ?', [amount, shiftId]);
      }
    } else if (txType === 'refund') {
      run('UPDATE shifts SET refunds_out = refunds_out + ? WHERE id = ?', [amount, shiftId]);
      if (paymentMethod === 'cash') {
        run('UPDATE shifts SET expected_cash = expected_cash - ? WHERE id = ?', [amount, shiftId]);
      }
    }
  }

  return { id: result.lastInsertRowid, shiftId };
}

/**
 * Helper: Sync member statuses (auto-expire past end_date, auto-unfreeze past freeze_end)
 */
export function syncMemberStatuses() {
  const today = new Date().toISOString().slice(0, 10);
  // Auto-unfreeze members whose freeze period has ended
  run(
    `UPDATE members SET status = 'active', freeze_start = '', freeze_end = ''
     WHERE status = 'frozen' AND freeze_end != '' AND freeze_end < ?`,
    [today]
  );
  // Auto-expire active members whose end_date has passed
  run(
    `UPDATE members SET status = 'expired'
     WHERE status = 'active' AND end_date != '' AND end_date < ?`,
    [today]
  );
}
