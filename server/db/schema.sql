-- ============================================================================
-- IronPulse Gym Pro — Commercial-Grade Relational SQLite Schema
-- Replaces the 40+ unnormalized legacy tables with a clean, indexed schema
-- covering every domain of a modern fitness center & supplements POS.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. White-Label Gym Settings & Configuration
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- 2. System Users & Role-Based Access Control (Admin, Manager, Receptionist, Coach)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'manager', 'receptionist', 'coach')) DEFAULT 'receptionist',
  phone TEXT DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 3. Subscription Plans / Packages (replaces `kind`, `mainkind`)
CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_en TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Gym',
  duration_days INTEGER NOT NULL DEFAULT 30,
  sessions_limit INTEGER NOT NULL DEFAULT 0, -- 0 = unlimited
  price REAL NOT NULL DEFAULT 0,
  invitations_count INTEGER NOT NULL DEFAULT 0,
  inbody_count INTEGER NOT NULL DEFAULT 0,
  steam_count INTEGER NOT NULL DEFAULT 0,
  freeze_days_allowed INTEGER NOT NULL DEFAULT 7,
  color TEXT DEFAULT '#10B981',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 4. Staff & Coaches (replaces `employee`, `coah`, `employee_job`)
CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barcode TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role_title TEXT NOT NULL DEFAULT 'Coach', -- Coach, Receptionist, Sales, Cleaner, Manager
  is_coach INTEGER NOT NULL DEFAULT 0,
  phone TEXT DEFAULT '',
  age INTEGER DEFAULT 0,
  base_salary REAL NOT NULL DEFAULT 0,
  pt_commission_pct REAL NOT NULL DEFAULT 40, -- % of PT revenue
  sales_target REAL NOT NULL DEFAULT 0,
  shift_hours INTEGER NOT NULL DEFAULT 8,
  active INTEGER NOT NULL DEFAULT 1,
  hire_date TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  notes TEXT DEFAULT ''
);

-- 5. Members (replaces `player`, `not_active`, `application`, `pic`)
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_code TEXT UNIQUE NOT NULL, -- Barcode ID (e.g. GYM-1001)
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT DEFAULT '',
  gender TEXT NOT NULL DEFAULT 'male' CHECK(gender IN ('male', 'female')),
  birth_date TEXT DEFAULT '',
  address TEXT DEFAULT '',
  job TEXT DEFAULT '',
  emergency_contact TEXT DEFAULT '',
  photo_url TEXT DEFAULT '',
  -- Active Subscription Snapshot
  plan_id INTEGER REFERENCES plans(id) ON DELETE SET NULL,
  plan_name TEXT DEFAULT '',
  start_date TEXT DEFAULT '',
  end_date TEXT DEFAULT '',
  sessions_total INTEGER NOT NULL DEFAULT 0,
  sessions_used INTEGER NOT NULL DEFAULT 0,
  -- Perks / Credits
  invitations_remaining INTEGER NOT NULL DEFAULT 0,
  inbody_remaining INTEGER NOT NULL DEFAULT 0,
  steam_remaining INTEGER NOT NULL DEFAULT 0,
  -- Financials
  total_fee REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  balance_due REAL NOT NULL DEFAULT 0,
  -- Status & Freeze
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'frozen', 'expired', 'inactive')),
  freeze_start TEXT DEFAULT '',
  freeze_end TEXT DEFAULT '',
  freeze_days_used INTEGER NOT NULL DEFAULT 0,
  -- Fitness Assessment & Health (replaces `application`)
  coach_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  fitness_goal TEXT DEFAULT '', -- Weight Loss, Muscle Gain, Fitness, Rehab
  health_notes TEXT DEFAULT '', -- Blood Pressure, Diabetes, Injury, etc.
  notes TEXT DEFAULT '',
  created_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_members_code ON members(member_code);
CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
CREATE INDEX IF NOT EXISTS idx_members_end_date ON members(end_date);

-- 6. Member Freeze History (replaces `player_stop`, `player_stop_list`)
CREATE TABLE IF NOT EXISTS member_freezes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  days INTEGER NOT NULL,
  fee REAL NOT NULL DEFAULT 0,
  reason TEXT DEFAULT '',
  handled_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 7. Member Subscription & Payment History (replaces `player_pay`, `player_date`, `player_money`)
CREATE TABLE IF NOT EXISTS member_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL DEFAULT 'subscription', -- subscription, renew, installment, upgrade, freeze_fee
  plan_name TEXT DEFAULT '',
  amount REAL NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash', -- cash, visa, instapay, vodafone_cash
  notes TEXT DEFAULT '',
  handled_by TEXT DEFAULT '',
  shift_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 8. Guest Invitations (replaces `invetaion`)
CREATE TABLE IF NOT EXISTS invitations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  guest_name TEXT NOT NULL,
  guest_phone TEXT NOT NULL DEFAULT '',
  guest_notes TEXT DEFAULT '',
  visit_date TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 9. Attendance / Barcode Check-In Logs (replaces `player_attend`, `player_attend_private`, `player_attend_class`)
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
  member_code TEXT NOT NULL,
  member_name TEXT NOT NULL,
  checkin_type TEXT NOT NULL DEFAULT 'gym', -- gym, pt, class, steam, inbody
  status TEXT NOT NULL DEFAULT 'allowed', -- allowed, warning, denied
  note TEXT DEFAULT '',
  checked_in_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_attendance_created ON attendance(created_at);

-- 10. Single-Day Passes / Walk-ins (replaces `only_time`, `kindonly`)
CREATE TABLE IF NOT EXISTS day_passes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  service_type TEXT NOT NULL DEFAULT 'Daily Gym Pass', -- Daily Gym Pass, InBody Only, Sauna/Steam, Ladies Day Pass
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL,
  total_price REAL NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  handled_by TEXT DEFAULT '',
  shift_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 11. Group Classes & Schedules (replaces `class`, `time`, `avalible`, `members`)
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  coach_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  schedule_days TEXT NOT NULL DEFAULT 'Sun, Tue, Thu',
  schedule_time TEXT NOT NULL DEFAULT '19:00',
  capacity INTEGER NOT NULL DEFAULT 20,
  sessions_count INTEGER NOT NULL DEFAULT 12,
  price REAL NOT NULL DEFAULT 0,
  color TEXT DEFAULT '#06B6D4',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS class_enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
  member_name TEXT NOT NULL,
  member_code TEXT DEFAULT '',
  sessions_total INTEGER NOT NULL DEFAULT 12,
  sessions_used INTEGER NOT NULL DEFAULT 0,
  total_fee REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 12. Personal Training (PT) Packages (replaces `pt`, `cpt`, `cpt2`)
CREATE TABLE IF NOT EXISTS pt_packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  coach_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  sessions_total INTEGER NOT NULL DEFAULT 12,
  sessions_used INTEGER NOT NULL DEFAULT 0,
  total_fee REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  coach_commission REAL NOT NULL DEFAULT 0,
  start_date TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  end_date TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active', -- active, completed, cancelled
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 13. InBody Body Composition & Nutrition Plans (replaces `inbody`, `details`)
CREATE TABLE IF NOT EXISTS inbody_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  record_date TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  weight_kg REAL DEFAULT 0,
  height_cm REAL DEFAULT 0,
  bmi REAL DEFAULT 0,
  body_fat_pct REAL DEFAULT 0,
  muscle_mass_kg REAL DEFAULT 0,
  water_pct REAL DEFAULT 0,
  -- Tape Measurements (cm)
  chest_cm REAL DEFAULT 0,
  waist_cm REAL DEFAULT 0,
  hips_cm REAL DEFAULT 0,
  arms_cm REAL DEFAULT 0,
  thighs_cm REAL DEFAULT 0,
  -- Nutrition / Diet Plan
  diet_type TEXT DEFAULT '',
  breakfast TEXT DEFAULT '',
  snack_1 TEXT DEFAULT '',
  lunch TEXT DEFAULT '',
  pre_workout TEXT DEFAULT '',
  post_workout TEXT DEFAULT '',
  dinner TEXT DEFAULT '',
  before_sleep TEXT DEFAULT '',
  forbidden_foods TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 14. Supplements Store & Cafe POS (replaces `item`, `item2`, `rest`, `smart-cash`)
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barcode TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Supplements', -- Supplements, Drinks, Snacks, Apparel, Accessories
  buy_price REAL NOT NULL DEFAULT 0,
  sell_price REAL NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 5,
  expiry_date TEXT DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS pos_sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_no TEXT UNIQUE NOT NULL,
  member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
  customer_name TEXT DEFAULT 'Walk-in',
  subtotal REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  profit REAL NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  handled_by TEXT DEFAULT '',
  shift_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS pos_sale_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL REFERENCES pos_sales(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  cost_price REAL NOT NULL DEFAULT 0,
  line_total REAL NOT NULL
);

-- 15. Staff Attendance & Payroll Advances (replaces `attend`, `coah_attend`, `employee_money`)
CREATE TABLE IF NOT EXISTS staff_attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  work_date TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  check_in TEXT NOT NULL,
  check_out TEXT DEFAULT '',
  hours_worked REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS staff_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  tx_type TEXT NOT NULL CHECK(tx_type IN ('advance', 'bonus', 'deduction', 'salary_payout')),
  amount REAL NOT NULL,
  note TEXT DEFAULT '',
  handled_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 16. Shifts & Cash Drawer Reconciliation (replaces `sheft`)
CREATE TABLE IF NOT EXISTS shifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  opened_by TEXT NOT NULL,
  closed_by TEXT DEFAULT '',
  opened_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  closed_at TEXT DEFAULT '',
  opening_cash REAL NOT NULL DEFAULT 0,
  cash_in REAL NOT NULL DEFAULT 0,
  visa_in REAL NOT NULL DEFAULT 0,
  wallet_in REAL NOT NULL DEFAULT 0,
  expenses_out REAL NOT NULL DEFAULT 0,
  refunds_out REAL NOT NULL DEFAULT 0,
  expected_cash REAL NOT NULL DEFAULT 0,
  counted_cash REAL DEFAULT NULL,
  variance REAL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'closed')),
  notes TEXT DEFAULT ''
);

-- 17. Unified Financial Ledger (replaces `gym_money`, `money_go`, `visa`, `visa_go`)
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tx_type TEXT NOT NULL CHECK(tx_type IN ('income', 'expense', 'refund')),
  category TEXT NOT NULL, -- subscription, pt, class, pos, day_pass, rent, utilities, maintenance, salaries, supplies, other
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash', -- cash, visa, instapay, vodafone_cash
  reference_id TEXT DEFAULT '',
  handled_by TEXT DEFAULT '',
  shift_id INTEGER REFERENCES shifts(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(tx_type);

-- 18. Gym Equipment & Maintenance Tracker (replaces `machine`)
CREATE TABLE IF NOT EXISTS equipment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'Strength', -- Cardio, Strength, Free Weights, Functional
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_value REAL NOT NULL DEFAULT 0,
  condition TEXT NOT NULL DEFAULT 'excellent' CHECK(condition IN ('excellent', 'good', 'needs_service', 'out_of_order')),
  last_service_date TEXT DEFAULT '',
  next_service_date TEXT DEFAULT '',
  notes TEXT DEFAULT ''
);
