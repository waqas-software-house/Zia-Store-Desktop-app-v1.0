-- Migration 004: Staff Enhancements, Attendance, Payroll, Audit Log & Backups Log
-- Creates tables with IF NOT EXISTS to guarantee schema integrity regardless of migration history

CREATE TABLE IF NOT EXISTS staff_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  photo_path TEXT,
  full_name TEXT NOT NULL,
  father_name TEXT,
  cnic_no TEXT,
  cnic_front_image TEXT,
  cnic_back_image TEXT,
  dob DATE,
  gender TEXT,
  phone TEXT,
  address TEXT,
  emergency_contact TEXT,
  join_date DATE,
  leave_date DATE,
  designation TEXT,
  salary_minor INTEGER DEFAULT 0,
  commission_percent REAL DEFAULT 0,
  documents_json TEXT,
  notes TEXT,
  role TEXT DEFAULT 'Cashier',
  pin TEXT,
  password_hash TEXT,
  max_discount_percent REAL DEFAULT 5,
  can_void INTEGER DEFAULT 0,
  can_override_price INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  user_id INTEGER,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced'
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  check_in DATETIME,
  check_out DATETIME,
  status TEXT DEFAULT 'present',
  notes TEXT
);

CREATE TABLE IF NOT EXISTS payroll (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  month_year TEXT NOT NULL,
  base_salary_minor INTEGER NOT NULL,
  commission_minor INTEGER DEFAULT 0,
  advance_deduction_minor INTEGER DEFAULT 0,
  net_payable_minor INTEGER NOT NULL,
  paid_at DATETIME,
  payment_method TEXT DEFAULT 'cash',
  status TEXT DEFAULT 'pending',
  notes TEXT
);

CREATE TABLE IF NOT EXISTS salary_advances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  amount_minor INTEGER NOT NULL,
  deducted_minor INTEGER DEFAULT 0,
  deducted INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  details_before TEXT,
  details_after TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS backups_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  backup_path TEXT NOT NULL,
  file_size_bytes INTEGER,
  trigger_type TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_staff_date ON attendance(staff_id, date);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_active ON staff_profiles(is_active) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payroll_staff_month ON payroll(staff_id, month_year);
CREATE INDEX IF NOT EXISTS idx_payroll_month ON payroll(month_year);
CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);
