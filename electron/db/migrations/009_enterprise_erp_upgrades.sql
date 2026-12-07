-- 009_enterprise_erp_upgrades.sql: Additive Enterprise POS & ERP Tables
-- 100% non-destructive: preserves all existing business data.

-- 1. Subcategories
CREATE TABLE IF NOT EXISTS subcategories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  UNIQUE(category_id, name)
);

-- 2. Stock Transfers (Branch / Warehouse / Shelf)
CREATE TABLE IF NOT EXISTS stock_transfers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transfer_no TEXT UNIQUE NOT NULL,
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  from_location TEXT NOT NULL DEFAULT 'Main Store',
  to_location TEXT NOT NULL,
  qty REAL NOT NULL,
  status TEXT DEFAULT 'completed' CHECK(status IN ('pending', 'in_transit', 'completed', 'cancelled')),
  notes TEXT,
  user_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 3. Store Promotions & Campaigns
CREATE TABLE IF NOT EXISTS promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  promo_type TEXT NOT NULL DEFAULT 'percentage' CHECK(promo_type IN ('percentage', 'fixed', 'buy_x_get_y', 'volume_tier', 'bundle')),
  discount_value REAL NOT NULL DEFAULT 0,
  min_qty REAL DEFAULT 1,
  free_qty REAL DEFAULT 0,
  category_id INTEGER,
  product_id INTEGER,
  start_date DATE,
  end_date DATE,
  is_active INTEGER DEFAULT 1,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Damaged, Expired & Shrinkage Goods Log
CREATE TABLE IF NOT EXISTS damaged_goods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  batch_no TEXT,
  qty REAL NOT NULL,
  cost_minor INTEGER NOT NULL DEFAULT 0,
  total_loss_minor INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT 'damaged' CHECK(reason IN ('damaged', 'expired', 'spoiled', 'lost', 'theft', 'other')),
  notes TEXT,
  recorded_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 5. Customer Loyalty Points Ledger
CREATE TABLE IF NOT EXISTS customer_loyalty_txns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  invoice_id INTEGER,
  points_delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL DEFAULT 0,
  txn_type TEXT NOT NULL DEFAULT 'earn' CHECK(txn_type IN ('earn', 'redeem', 'adjust', 'bonus')),
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

-- Performance indexes for new tables
CREATE INDEX IF NOT EXISTS idx_subcategories_cat ON subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_stock_transfers_prod ON stock_transfers(product_id);
CREATE INDEX IF NOT EXISTS idx_damaged_goods_prod ON damaged_goods(product_id);
CREATE INDEX IF NOT EXISTS idx_damaged_goods_date ON damaged_goods(created_at);
CREATE INDEX IF NOT EXISTS idx_loyalty_customer ON customer_loyalty_txns(customer_id);
CREATE INDEX IF NOT EXISTS idx_promotions_active ON promotions(is_active, start_date, end_date);
