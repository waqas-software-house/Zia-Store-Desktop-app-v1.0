-- 007_schema_integrity.sql
-- Repairs any legacy schema omissions to bring the database to 100% PRD v2 compliance.

-- 1. Create missing tables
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

CREATE TABLE IF NOT EXISTS expense_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS print_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  template_type TEXT NOT NULL,
  content TEXT NOT NULL,
  is_default INTEGER DEFAULT 0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed default print templates if table is empty
INSERT OR IGNORE INTO print_templates (id, name, template_type, content, is_default)
VALUES (1, 'Standard Thermal 80mm', 'thermal_80mm', '{{business_name}}\n{{address}}\nPhone: {{phone}}\nInvoice: #{{invoice_no}}\nDate: {{date}}\n--------------------------------\n{{items}}\n--------------------------------\nTotal: Rs. {{grand_total}}\nPaid: Rs. {{paid}}\nChange: Rs. {{change}}\nThank you for shopping with us!', 1);

INSERT OR IGNORE INTO print_templates (id, name, template_type, content, is_default)
VALUES (2, 'Compact Thermal 58mm', 'thermal_58mm', '{{business_name}}\n#{{invoice_no}} {{date}}\n------------------------\n{{items}}\n------------------------\nTotal: Rs. {{grand_total}}\nPaid: Rs. {{paid}}', 1);

INSERT OR IGNORE INTO expense_categories (id, name, description) VALUES
  (1, 'Rent', 'Shop and warehouse rental expenses'),
  (2, 'Electricity', 'WAPDA electricity bills and generator fuel'),
  (3, 'Salaries', 'Staff wages and bonuses'),
  (4, 'Maintenance', 'Store fixtures and IT maintenance'),
  (5, 'Refreshments', 'Customer and staff tea/refreshments'),
  (6, 'Miscellaneous', 'General operating expenses');
