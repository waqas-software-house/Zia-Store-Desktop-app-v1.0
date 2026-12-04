-- Migration 003: Notifications, salary advances, expenses, and fix missing columns
-- Run automatically by the migration runner on startup

-- Notifications table for in-app alerts
CREATE TABLE IF NOT EXISTS notifications (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  type        TEXT NOT NULL DEFAULT 'info' CHECK(type IN ('info','warning','error','success')),
  is_read     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(is_read) WHERE is_read = 0;

-- Salary advances
CREATE TABLE IF NOT EXISTS salary_advances (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id    INTEGER NOT NULL REFERENCES staff_profiles(id),
  amount_minor INTEGER NOT NULL,
  notes       TEXT,
  deducted    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_salary_advances_staff ON salary_advances(staff_id);

-- General expenses (for P&L report)
CREATE TABLE IF NOT EXISTS expenses (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  category      TEXT NOT NULL,
  description   TEXT,
  amount_minor  INTEGER NOT NULL,
  expense_date  TEXT NOT NULL DEFAULT (date('now')),
  user_id       INTEGER REFERENCES users(id),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);

-- Add cost_minor to invoice_items if missing (graceful)
DROP TABLE IF EXISTS _alter_check;
CREATE TEMP TABLE _alter_check AS SELECT sql FROM sqlite_master WHERE type='table' AND name='invoice_items';
