import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SqlDatabase } from '../database';

let profile: string;
let db: SqlDatabase | undefined;

vi.mock('electron', () => ({ app: { isPackaged: true, getPath: () => profile } }));
vi.mock('electron-log', () => ({
  default: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

beforeEach(() => {
  vi.resetModules();
  profile = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'zia-db-startup-'));
});

afterEach(() => {
  db?.close?.();
  db = undefined;
  fs.rmSync(profile, { recursive: true, force: true });
});

it('initializes an empty profile through the latest migration with the default register', async () => {
  const { initDatabase } = await import('../database');
  db = await initDatabase();

  expect(db.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
  expect(db.prepare('SELECT name FROM _migrations ORDER BY id').all().map(row => row.name)).toEqual(
    fs.readdirSync(path.resolve('electron/db/migrations')).filter(name => name.endsWith('.sql')).sort(),
  );
  expect(db.prepare('SELECT id, name, terminal_id FROM cash_registers').all()).toEqual([
    { id: 1, name: 'Counter 01', terminal_id: 'POS-001' },
  ]);
  expect(db.prepare('SELECT 1 FROM products LIMIT 1').get()).toBeDefined();
});

it('upgrades a pre-005 database without changing registers or seeding over existing settings', async () => {
  const { getDatabasePath, initDatabase } = await import('../database');
  const legacy = new Database(getDatabasePath());
  try {
    legacy.exec(fs.readFileSync(path.resolve('electron/db/migrations/001_init.sql'), 'utf8'));
    legacy.exec(`
      INSERT INTO branches (id, name, code) VALUES (7, 'Existing Branch', 'EX7');
      INSERT INTO cash_registers (id, name, branch_id, is_active) VALUES (1, 'Existing Counter', 7, 0);
      INSERT INTO settings (key, value) VALUES ('store_name', 'Existing Store');
    `);
  } finally {
    legacy.close();
  }

  db = await initDatabase();

  expect(db.prepare('SELECT id, name, branch_id, is_active, terminal_id FROM cash_registers').all()).toEqual([
    { id: 1, name: 'Existing Counter', branch_id: 7, is_active: 0, terminal_id: null },
  ]);
  expect(db.prepare('SELECT value FROM settings WHERE key = ?').get('store_name')).toEqual({ value: 'Existing Store' });
  expect(db.prepare('SELECT 1 FROM products LIMIT 1').get()).toBeUndefined();
  expect(db.prepare('SELECT 1 FROM _migrations WHERE name = ?').get('005_business_modules.sql')).toBeDefined();

  const backupPath = db.prepare('SELECT backup_path FROM backups_log WHERE trigger_type = ?').get('pre-migration').backup_path;
  const backup = new Database(backupPath, { readonly: true, fileMustExist: true });
  try {
    expect(backup.prepare('SELECT name FROM cash_registers WHERE id = 1').get()).toEqual({ name: 'Existing Counter' });
  } finally {
    backup.close();
  }
});
