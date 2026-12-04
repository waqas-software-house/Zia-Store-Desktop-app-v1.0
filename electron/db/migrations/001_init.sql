-- 001_init.sql: Complete Production-Grade SQLite Schema with Offline Sync & ERP Tables

PRAGMA foreign_keys = ON;

-- 1. Settings & Store Profile
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS business_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  email TEXT,
  ntn_strn TEXT,
  receipt_header TEXT,
  receipt_footer TEXT,
  logo_blob BLOB,
  logo_path TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS branding (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  logo_path TEXT,
  splash_image TEXT,
  splash_tagline TEXT DEFAULT 'Fast. Offline. Resilient.',
  splash_bg TEXT DEFAULT '#0f172a',
  splash_duration INTEGER DEFAULT 2000,
  splash_animation TEXT DEFAULT 'fade',
  favicon TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users, Roles & Permissions
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INTEGER NOT NULL,
  permission_id INTEGER NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  username TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role_id INTEGER NOT NULL,
  pin TEXT,
  password_hash TEXT,
  lang_pref TEXT DEFAULT 'en',
  theme_pref TEXT DEFAULT 'light',
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced',
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 3. Branches, Categories, Brands & Units
CREATE TABLE IF NOT EXISTS branches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  address TEXT,
  phone TEXT,
  is_active INTEGER DEFAULT 1,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced'
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  name TEXT UNIQUE NOT NULL,
  color TEXT DEFAULT '#3b82f6',
  sort_order INTEGER DEFAULT 0,
  image_url TEXT,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced'
);

CREATE TABLE IF NOT EXISTS brands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced'
);

CREATE TABLE IF NOT EXISTS units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  short_code TEXT NOT NULL
);

-- 4. Products, Barcodes, Variants & Batches
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  sku TEXT UNIQUE NOT NULL,
  barcode TEXT,
  name TEXT NOT NULL,
  name_alt TEXT,
  category_id INTEGER NOT NULL,
  brand_id INTEGER,
  unit_id INTEGER,
  cost_minor INTEGER NOT NULL DEFAULT 0,
  sale_price_minor INTEGER NOT NULL DEFAULT 0,
  min_price_minor INTEGER DEFAULT 0,
  tax_rate_percent REAL DEFAULT 0,
  track_stock INTEGER DEFAULT 1,
  current_stock REAL DEFAULT 0,
  reorder_level REAL DEFAULT 5,
  is_active INTEGER DEFAULT 1,
  image TEXT,
  image_path TEXT,
  thumb_path TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced',
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (brand_id) REFERENCES brands(id),
  FOREIGN KEY (unit_id) REFERENCES units(id)
);

CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_uuid ON products(uuid);

CREATE TABLE IF NOT EXISTS product_barcodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  barcode TEXT UNIQUE NOT NULL,
  description TEXT,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  variant_name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  barcode TEXT,
  price_diff_minor INTEGER DEFAULT 0,
  stock REAL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stock_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  product_id INTEGER NOT NULL,
  batch_no TEXT NOT NULL,
  expiry_date DATE,
  qty REAL NOT NULL,
  cost_minor INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced',
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  product_id INTEGER NOT NULL,
  type TEXT NOT NULL, -- sale, return, purchase, adjust, transfer, opening
  qty REAL NOT NULL,
  cost_minor INTEGER NOT NULL DEFAULT 0,
  ref_type TEXT,
  ref_id TEXT,
  user_id INTEGER,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_prod ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_date ON stock_movements(created_at);

-- 5. Customers & Contacts
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  father_name TEXT,
  cnic_no TEXT,
  cnic_front_image TEXT,
  cnic_back_image TEXT,
  photo_path TEXT,
  dob DATE,
  phone TEXT,
  whatsapp TEXT,
  address TEXT,
  guarantor_name TEXT,
  guarantor_phone TEXT,
  credit_limit_minor INTEGER DEFAULT 0,
  due_days INTEGER DEFAULT 30,
  opening_balance_minor INTEGER DEFAULT 0,
  current_balance_minor INTEGER DEFAULT 0,
  tax_status TEXT DEFAULT 'Non-Filer',
  price_tier TEXT,
  notes TEXT,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced'
);

CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_cnic ON customers(cnic_no);
CREATE INDEX IF NOT EXISTS idx_customers_uuid ON customers(uuid);

CREATE TABLE IF NOT EXISTS customer_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  contact_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

-- 6. Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  company_name TEXT,
  logo_image TEXT,
  contact_persons TEXT,
  phone TEXT,
  email TEXT,
  ntn_strn TEXT,
  bank_name TEXT,
  bank_account_title TEXT,
  bank_iban TEXT,
  address TEXT,
  documents TEXT,
  opening_balance_minor INTEGER DEFAULT 0,
  current_balance_minor INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced'
);

-- 7. Cash Registers & Sessions
CREATE TABLE IF NOT EXISTS cash_registers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  branch_id INTEGER NOT NULL,
  is_active INTEGER DEFAULT 1,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE IF NOT EXISTS register_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  register_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  closed_at DATETIME,
  opening_cash_minor INTEGER NOT NULL,
  closing_cash_minor INTEGER,
  expected_cash_minor INTEGER,
  difference_minor INTEGER,
  notes TEXT,
  status TEXT DEFAULT 'open',
  FOREIGN KEY (register_id) REFERENCES cash_registers(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 8. Counters & Invoices
CREATE TABLE IF NOT EXISTS invoice_counters (
  series TEXT PRIMARY KEY,
  next_no INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  invoice_no INTEGER NOT NULL,
  series TEXT NOT NULL DEFAULT 'INV',
  date DATETIME DEFAULT CURRENT_TIMESTAMP,
  customer_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed', -- draft, completed, held, void, returned
  total_qty REAL NOT NULL,
  sub_total_minor INTEGER NOT NULL,
  discount_minor INTEGER NOT NULL DEFAULT 0,
  tax_rate_percent REAL NOT NULL DEFAULT 0,
  tax_minor INTEGER NOT NULL DEFAULT 0,
  grand_total_minor INTEGER NOT NULL,
  paid_minor INTEGER NOT NULL DEFAULT 0,
  balance_minor INTEGER NOT NULL DEFAULT 0,
  payment_type TEXT NOT NULL DEFAULT 'cash',
  user_id INTEGER,
  register_session_id INTEGER,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced',
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (register_session_id) REFERENCES register_sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_invoices_no ON invoices(invoice_no);
CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(date);
CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_uuid ON invoices(uuid);

CREATE TABLE IF NOT EXISTS invoice_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  invoice_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  description TEXT NOT NULL,
  qty REAL NOT NULL,
  rate_minor INTEGER NOT NULL,
  cost_minor INTEGER NOT NULL DEFAULT 0,
  line_discount_minor INTEGER NOT NULL DEFAULT 0,
  line_tax_minor INTEGER NOT NULL DEFAULT 0,
  line_total_minor INTEGER NOT NULL,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  invoice_id INTEGER NOT NULL,
  method TEXT NOT NULL, -- cash, card, bank, credit, split
  amount_minor INTEGER NOT NULL,
  tendered_minor INTEGER,
  change_minor INTEGER,
  reference TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS held_invoices (
  id TEXT PRIMARY KEY,
  invoice_no INTEGER NOT NULL,
  held_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  customer_id INTEGER NOT NULL,
  customer_name TEXT,
  total_qty REAL NOT NULL,
  grand_total_minor INTEGER NOT NULL,
  payload_json TEXT NOT NULL
);

-- 9. Sales Returns
CREATE TABLE IF NOT EXISTS sales_returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  return_no TEXT UNIQUE NOT NULL,
  invoice_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  total_refund_minor INTEGER NOT NULL,
  reason TEXT,
  user_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced',
  FOREIGN KEY (invoice_id) REFERENCES invoices(id),
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS sales_return_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  return_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  qty REAL NOT NULL,
  rate_minor INTEGER NOT NULL,
  refund_minor INTEGER NOT NULL,
  restock_item INTEGER DEFAULT 1,
  FOREIGN KEY (return_id) REFERENCES sales_returns(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 10. Purchases & Supplier Flows
CREATE TABLE IF NOT EXISTS purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  purchase_no TEXT UNIQUE NOT NULL,
  supplier_id INTEGER NOT NULL,
  date DATETIME DEFAULT CURRENT_TIMESTAMP,
  sub_total_minor INTEGER NOT NULL,
  discount_minor INTEGER DEFAULT 0,
  tax_minor INTEGER DEFAULT 0,
  grand_total_minor INTEGER NOT NULL,
  paid_minor INTEGER DEFAULT 0,
  balance_minor INTEGER DEFAULT 0,
  status TEXT DEFAULT 'received',
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced',
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

CREATE TABLE IF NOT EXISTS purchase_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  purchase_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  qty REAL NOT NULL,
  cost_minor INTEGER NOT NULL,
  total_minor INTEGER NOT NULL,
  FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS purchase_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  purchase_id INTEGER NOT NULL,
  method TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  reference TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS purchase_returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  purchase_id INTEGER NOT NULL,
  supplier_id INTEGER NOT NULL,
  amount_minor INTEGER NOT NULL,
  reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (purchase_id) REFERENCES purchases(id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

-- 11. Accounting & Double-Entry Ledger
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- Asset, Liability, Equity, Revenue, Expense
  parent_id INTEGER,
  balance_minor INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  FOREIGN KEY (parent_id) REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_no TEXT UNIQUE NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  memo TEXT,
  ref_type TEXT,
  ref_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS journal_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  journal_id INTEGER NOT NULL,
  account_id INTEGER NOT NULL,
  debit_minor INTEGER DEFAULT 0,
  credit_minor INTEGER DEFAULT 0,
  notes TEXT,
  FOREIGN KEY (journal_id) REFERENCES journal_entries(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  party_type TEXT NOT NULL, -- customer, supplier
  party_id INTEGER NOT NULL,
  date DATETIME DEFAULT CURRENT_TIMESTAMP,
  debit_minor INTEGER DEFAULT 0,
  credit_minor INTEGER DEFAULT 0,
  balance_after_minor INTEGER NOT NULL,
  ref_type TEXT,
  ref_id TEXT,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ledger_party ON ledger_entries(party_type, party_id);
CREATE INDEX IF NOT EXISTS idx_ledger_date ON ledger_entries(date);

-- 12. Cash Book & Expenses
CREATE TABLE IF NOT EXISTS cash_book (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL, -- in, out
  amount_minor INTEGER NOT NULL,
  category TEXT NOT NULL,
  note TEXT,
  shift_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (shift_id) REFERENCES register_sessions(id)
);

CREATE TABLE IF NOT EXISTS expense_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  expense_date DATE DEFAULT CURRENT_DATE,
  category_id INTEGER,
  category TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  paid_to TEXT,
  notes TEXT,
  payment_method TEXT DEFAULT 'cash',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES expense_categories(id)
);

-- 13. Staff, Attendance & Payroll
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
  designation TEXT,
  salary_minor INTEGER DEFAULT 0,
  commission_percent REAL DEFAULT 0,
  documents_json TEXT,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  device_id TEXT,
  sync_state TEXT DEFAULT 'synced'
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  check_in DATETIME,
  check_out DATETIME,
  status TEXT DEFAULT 'present', -- present, absent, leave, late
  notes TEXT,
  FOREIGN KEY (staff_id) REFERENCES staff_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS salary_advances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  amount_minor INTEGER NOT NULL,
  deducted_minor INTEGER DEFAULT 0,
  notes TEXT,
  FOREIGN KEY (staff_id) REFERENCES staff_profiles(id)
);

CREATE TABLE IF NOT EXISTS payroll (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  month_year TEXT NOT NULL, -- YYYY-MM
  base_salary_minor INTEGER NOT NULL,
  commission_minor INTEGER DEFAULT 0,
  advance_deduction_minor INTEGER DEFAULT 0,
  net_payable_minor INTEGER NOT NULL,
  paid_at DATETIME,
  payment_method TEXT DEFAULT 'cash',
  FOREIGN KEY (staff_id) REFERENCES staff_profiles(id)
);

-- 14. Devices (Paired Phone Scanners) & Local Sync
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  ip_address TEXT,
  last_seen DATETIME,
  revoked INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_uuid TEXT NOT NULL,
  operation TEXT NOT NULL, -- create, update, delete
  payload_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  attempts INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sync_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sync_type TEXT NOT NULL,
  status TEXT NOT NULL, -- success, failure
  message TEXT,
  items_count INTEGER DEFAULT 0,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  is_read INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 15. Audit Log, Print Templates & Backups Log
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

CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log(timestamp);

CREATE TABLE IF NOT EXISTS print_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  template_type TEXT NOT NULL, -- thermal_80mm, thermal_58mm, a4, a5
  content TEXT NOT NULL,
  is_default INTEGER DEFAULT 0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS backups_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  backup_path TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  trigger_type TEXT NOT NULL, -- pre-migration, pre-update, manual, auto
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
