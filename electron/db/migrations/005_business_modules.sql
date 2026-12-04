-- Migration 005: Business Modules Enhancements
-- Adds supporting tables & columns for Sales, Purchases, Accounts, Cash, and Register

-- 1. Bank and Wallet Accounts
CREATE TABLE IF NOT EXISTS bank_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_type TEXT DEFAULT 'bank' CHECK(account_type IN ('bank', 'wallet', 'safe', 'petty_cash')),
  balance_minor INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed default bank and mobile wallet accounts
INSERT OR IGNORE INTO bank_accounts (id, name, bank_name, account_number, account_type, balance_minor)
VALUES
  (1, 'Meezan Corporate Account', 'Meezan Bank Ltd', '0201-0102938475', 'bank', 25000000),
  (2, 'Bank Alfalah Main', 'Bank Alfalah Ltd', '5512-9988776655', 'bank', 12000000),
  (3, 'JazzCash Merchant Wallet', 'Mobilink Microfinance Bank', '0300-1234567', 'wallet', 4500000),
  (4, 'EasyPaisa Business Wallet', 'Telenor Microfinance Bank', '0345-5566778', 'wallet', 3200000),
  (5, 'Store Petty Cash Box', 'In-Store Safe Float', 'PETTY-01', 'petty_cash', 1000000);

-- 2. Inter-Account Fund Transfers
CREATE TABLE IF NOT EXISTS fund_transfers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_account_id INTEGER,
  to_account_id INTEGER,
  from_name TEXT NOT NULL,
  to_name TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  transfer_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  reference TEXT,
  notes TEXT,
  user_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Quotations / Estimates
CREATE TABLE IF NOT EXISTS quotations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_no TEXT UNIQUE NOT NULL,
  customer_id INTEGER,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  date DATE DEFAULT CURRENT_DATE,
  valid_until DATE,
  sub_total_minor INTEGER NOT NULL,
  discount_minor INTEGER DEFAULT 0,
  tax_minor INTEGER DEFAULT 0,
  grand_total_minor INTEGER NOT NULL,
  items_json TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'sent', 'accepted', 'converted', 'expired')),
  notes TEXT,
  converted_invoice_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Delivery Notes
CREATE TABLE IF NOT EXISTS delivery_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  note_no TEXT UNIQUE NOT NULL,
  invoice_id INTEGER REFERENCES invoices(id),
  customer_id INTEGER,
  customer_name TEXT NOT NULL,
  delivery_address TEXT,
  driver_name TEXT,
  vehicle_no TEXT,
  dispatched_at DATETIME,
  delivered_at DATETIME,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'in_transit', 'delivered', 'returned')),
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 5. Safe additions to purchases for PO / GRN / landed costs
CREATE INDEX IF NOT EXISTS idx_purchases_supplier ON purchases(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(date);
CREATE INDEX IF NOT EXISTS idx_quotations_customer ON quotations(customer_id);
CREATE INDEX IF NOT EXISTS idx_delivery_notes_invoice ON delivery_notes(invoice_id);

-- 6. Ensure cash_registers and register_sessions tables exist (for DBs that missed migration 001 partially)
CREATE TABLE IF NOT EXISTS cash_registers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT 'Counter 01',
  terminal_id TEXT UNIQUE,
  ip_address TEXT,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO cash_registers (id, name, terminal_id) VALUES (1, 'Counter 01', 'POS-001');

CREATE TABLE IF NOT EXISTS register_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  register_id INTEGER NOT NULL DEFAULT 1,
  user_id INTEGER NOT NULL DEFAULT 1,
  cashier_name TEXT,
  opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  closed_at DATETIME,
  opening_cash_minor INTEGER NOT NULL DEFAULT 0,
  closing_cash_minor INTEGER,
  expected_cash_minor INTEGER,
  difference_minor INTEGER,
  notes TEXT,
  status TEXT DEFAULT 'open',
  opening_denominations_json TEXT,
  closing_denominations_json TEXT,
  cash_in_minor INTEGER DEFAULT 0,
  cash_out_minor INTEGER DEFAULT 0,
  handover_notes TEXT,
  is_blind_closed INTEGER DEFAULT 0,
  cash_sales_minor INTEGER DEFAULT 0,
  card_sales_minor INTEGER DEFAULT 0,
  credit_sales_minor INTEGER DEFAULT 0,
  total_invoices INTEGER DEFAULT 0
);

-- 7. Sales Returns table (ensure it exists)
CREATE TABLE IF NOT EXISTS sales_returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  return_no INTEGER NOT NULL,
  original_invoice_id INTEGER REFERENCES invoices(id),
  original_invoice_no INTEGER,
  customer_id INTEGER,
  customer_name TEXT,
  return_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  items_json TEXT NOT NULL,
  total_qty REAL NOT NULL DEFAULT 0,
  refund_minor INTEGER NOT NULL DEFAULT 0,
  refund_method TEXT DEFAULT 'cash',
  reason TEXT,
  processed_by TEXT,
  shift_id INTEGER,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
