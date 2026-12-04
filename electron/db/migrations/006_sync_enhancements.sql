-- Migration 006: Sync Enhancements and Per-Table State
-- Adds per-table sync state, sync configuration defaults, and device tracking

-- 1. Per-table sync state tracker
CREATE TABLE IF NOT EXISTS sync_state (
  table_name TEXT PRIMARY KEY,
  last_synced_at DATETIME,
  last_cursor TEXT,
  pending_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'idle' CHECK(status IN ('idle', 'syncing', 'error', 'paused')),
  last_error TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed core syncable tables
INSERT OR IGNORE INTO sync_state (table_name, status) VALUES
  ('products', 'idle'),
  ('categories', 'idle'),
  ('customers', 'idle'),
  ('suppliers', 'idle'),
  ('invoices', 'idle'),
  ('invoice_items', 'idle'),
  ('stock_movements', 'idle'),
  ('ledger_entries', 'idle'),
  ('cash_book', 'idle'),
  ('payments', 'idle'),
  ('sales_returns', 'idle');

-- 2. Sync Configuration Table
CREATE TABLE IF NOT EXISTS sync_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO sync_config (key, value) VALUES
  ('sync_enabled', 'false'),
  ('sync_provider', 'mock'),
  ('server_url', 'http://localhost:4000'),
  ('device_token', 'dev-pos-terminal-01'),
  ('branch_id', 'BR-01'),
  ('device_id', 'DEV-WIN-01'),
  ('auto_sync_interval_seconds', '60'),
  ('last_full_sync', '');

-- 3. Ensure sync_outbox and sync_log tables exist
CREATE TABLE IF NOT EXISTS sync_outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_uuid TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  attempts INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sync_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sync_type TEXT NOT NULL,
  status TEXT NOT NULL,
  message TEXT,
  items_count INTEGER DEFAULT 0,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME
);

-- 4. Indexes for fast sync outbox queries
CREATE INDEX IF NOT EXISTS idx_sync_outbox_created ON sync_outbox(created_at ASC);
CREATE INDEX IF NOT EXISTS idx_sync_outbox_entity ON sync_outbox(entity_type, entity_uuid);
CREATE INDEX IF NOT EXISTS idx_sync_log_started ON sync_log(started_at DESC);
