// electron/services/__tests__/backupRestore.test.ts
// Verifies Part 11: SQLite Online Backup, One-Click Restore, Safety Snapshots & Diagnostics
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import os from 'os';
import {
  createDatabaseBackup,
  restoreDatabase,
  getDatabaseDiagnostics,
  vacuumDatabase,
  reindexDatabase,
} from '../../backup/backupService';

describe('Part 11 — Database Backup, Safety Snapshots & Restore Integrity', () => {
  let tempDir: string;
  let dbFilePath: string;
  let backupDir: string;
  let db: any;

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pos-backup-test-'));
    dbFilePath = path.join(tempDir, 'pos_test_database.sqlite');
    backupDir = path.join(tempDir, 'backups');
    fs.mkdirSync(backupDir, { recursive: true });

    // Initialize database file on disk
    db = new Database(dbFilePath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        cost_minor INTEGER NOT NULL,
        sale_price_minor INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        current_balance_minor INTEGER DEFAULT 0
      );
    `);

    // Insert baseline product
    db.prepare('INSERT INTO products (name, cost_minor, sale_price_minor) VALUES (?, ?, ?)')
      .run('PANADOL EXTRA 500MG', 1000, 1500);
  });

  afterAll(() => {
    if (db) {
      try { db.close(); } catch (_) {}
    }
    if (fs.existsSync(tempDir)) {
      try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
    }
  });

  it('creates an atomic timestamped backup copy with WAL checkpoint and metadata logging', () => {
    const backupResult = createDatabaseBackup(dbFilePath, 'manual', db, backupDir);
    expect(backupResult.success).toBe(true);
    expect(backupResult.backupPath).toBeDefined();
    expect(fs.existsSync(backupResult.backupPath!)).toBe(true);

    const stats = fs.statSync(backupResult.backupPath!);
    expect(stats.size).toBeGreaterThan(0);

    // Verify backups_log table entry
    const logEntry = db.prepare('SELECT * FROM backups_log WHERE backup_path = ?').get(backupResult.backupPath!) as any;
    expect(logEntry).toBeDefined();
    expect(logEntry.trigger_type).toBe('manual');
  });

  it('restores database safely, creating an automatic pre-restore safety copy and rolling back post-backup mutations', () => {
    // 1. Take snapshot of baseline state (1 product)
    const snapshotRes = createDatabaseBackup(dbFilePath, 'manual', db, backupDir);
    expect(snapshotRes.success).toBe(true);
    const snapshotPath = snapshotRes.backupPath!;

    // 2. Mutate active database by inserting new product
    db.prepare('INSERT INTO products (name, cost_minor, sale_price_minor) VALUES (?, ?, ?)')
      .run('UNSAVED ITEM ADDED AFTER BACKUP', 5000, 7500);

    const mutatedCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as any).c;
    expect(mutatedCount).toBe(2);

    // Close db handle before file swap
    db.close();

    // 3. Perform one-click restore from baseline snapshot
    const restoreRes = restoreDatabase(snapshotPath, dbFilePath);
    expect(restoreRes.success).toBe(true);
    expect(restoreRes.safetyCopyPath).toBeDefined();
    expect(fs.existsSync(restoreRes.safetyCopyPath!)).toBe(true);

    // 4. Reopen db and verify state was restored back to 1 baseline product
    db = new Database(dbFilePath);
    const restoredProducts = db.prepare('SELECT * FROM products').all() as any[];
    expect(restoredProducts).toHaveLength(1);
    expect(restoredProducts[0].name).toBe('PANADOL EXTRA 500MG');
  });

  it('collects database diagnostics and validates PRAGMA integrity check', () => {
    const diagnostics = getDatabaseDiagnostics(dbFilePath, db);
    expect(diagnostics.dbSizeBytes).toBeGreaterThan(0);
    expect(diagnostics.pageSizeBytes).toBe(4096);
    expect(diagnostics.integrityStatus).toBe('ok');
    expect(diagnostics.tableCounts.products).toBe(1);
  });

  it('executes VACUUM and REINDEX maintenance routines without error', () => {
    const vacRes = vacuumDatabase(db);
    expect(vacRes.success).toBe(true);

    const reindexRes = reindexDatabase(db);
    expect(reindexRes.success).toBe(true);
  });
});
