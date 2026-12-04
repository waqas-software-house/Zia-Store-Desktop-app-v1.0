// electron/sync/__tests__/syncMerge.test.ts
// Verifies Part 9 Offline-First Sync Invariant:
// offline edits on two devices → conflict-free merge
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { SyncEngine, type SyncPayload } from '../syncEngine';

describe('Part 9 — Offline Multi-Device Conflict-Free Sync Engine', () => {
  let dbA: any;
  let dbB: any;
  let engineA: SyncEngine;
  let engineB: SyncEngine;

  const createSchema = (db: any) => {
    db.pragma('foreign_keys = OFF');
    db.exec(`
      CREATE TABLE IF NOT EXISTS sync_outbox (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entity_type TEXT NOT NULL,
        entity_uuid TEXT NOT NULL,
        operation TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS sync_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_type TEXT NOT NULL,
        status TEXT NOT NULL,
        message TEXT,
        items_count INTEGER DEFAULT 0,
        completed_at DATETIME
      );

      CREATE TABLE IF NOT EXISTS sync_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS sync_state (
        table_name TEXT PRIMARY KEY,
        last_synced_at DATETIME,
        status TEXT DEFAULT 'idle'
      );

      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uuid TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        price_minor INTEGER NOT NULL,
        cost_minor INTEGER DEFAULT 0,
        current_stock REAL DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        deleted_at DATETIME
      );

      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uuid TEXT UNIQUE NOT NULL,
        invoice_no INTEGER NOT NULL,
        total_minor INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS stock_movements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uuid TEXT UNIQUE NOT NULL,
        product_id INTEGER,
        type TEXT NOT NULL,
        qty REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  };

  beforeEach(() => {
    dbA = new Database(':memory:');
    dbB = new Database(':memory:');
    createSchema(dbA);
    createSchema(dbB);

    engineA = new SyncEngine(dbA);
    engineB = new SyncEngine(dbB);
  });

  it('resolves master data edits via Last-Write-Wins (LWW) conflict rule', () => {
    const prodUuid = 'prod-uuid-rice-001';

    // Initial state seeded on Device A
    dbA.prepare(`
      INSERT INTO products (uuid, name, price_minor, updated_at)
      VALUES (?, 'Basmati Rice 5kg', 150000, '2026-10-01T10:00:00Z')
    `).run(prodUuid);

    // Device B has same initial state
    dbB.prepare(`
      INSERT INTO products (uuid, name, price_minor, updated_at)
      VALUES (?, 'Basmati Rice 5kg', 150000, '2026-10-01T10:00:00Z')
    `).run(prodUuid);

    // Device A edits product offline at T1 (10:15)
    const editA: SyncPayload = {
      entityType: 'products',
      entityUuid: prodUuid,
      operation: 'update',
      payloadJson: JSON.stringify({ name: 'Basmati Rice 5kg', price_minor: 160000, updated_at: '2026-10-01T10:15:00Z' }),
      updatedAt: '2026-10-01T10:15:00Z',
    };
    engineA.enqueueChange(editA.entityType, editA.entityUuid, editA.operation, JSON.parse(editA.payloadJson));

    // Device B edits same product offline at T2 (10:30, after T1)
    const editB: SyncPayload = {
      entityType: 'products',
      entityUuid: prodUuid,
      operation: 'update',
      payloadJson: JSON.stringify({ name: 'Super Basmati Rice 5kg', price_minor: 165000, updated_at: '2026-10-01T10:30:00Z' }),
      updatedAt: '2026-10-01T10:30:00Z',
    };
    dbB.prepare(`
      UPDATE products SET name = 'Super Basmati Rice 5kg', price_minor = 165000, updated_at = '2026-10-01T10:30:00Z'
      WHERE uuid = ?
    `).run(prodUuid);
    engineB.enqueueChange(editB.entityType, editB.entityUuid, editB.operation, JSON.parse(editB.payloadJson));

    // Now merge: Device A receives Device B's newer change (T2 > T1)
    const appliedNewerOnA = engineA.applyRemoteChange(editB);
    expect(appliedNewerOnA).toBe(true);

    const prodOnA = dbA.prepare('SELECT * FROM products WHERE uuid = ?').get(prodUuid);
    expect(prodOnA.name).toBe('Super Basmati Rice 5kg');
    expect(prodOnA.price_minor).toBe(165000);

    // Now suppose Device B receives Device A's older change (T1 < T2)
    // LWW rule MUST NOT overwrite Device B's newer changes
    const appliedOlderOnB = engineB.applyRemoteChange(editA);
    expect(appliedOlderOnB).toBe(false);

    const prodOnB = dbB.prepare('SELECT * FROM products WHERE uuid = ?').get(prodUuid);
    expect(prodOnB.name).toBe('Super Basmati Rice 5kg');
    expect(prodOnB.price_minor).toBe(165000);

    // Both devices converge to the exact same state deterministically
    expect(prodOnA.price_minor).toBe(prodOnB.price_minor);
    expect(prodOnA.name).toBe(prodOnB.name);
  });

  it('merges append-only invoices and stock movements without collision', () => {
    // Device A creates an invoice offline
    const invoiceA: SyncPayload = {
      entityType: 'invoices',
      entityUuid: 'inv-uuid-device-a-001',
      operation: 'create',
      payloadJson: JSON.stringify({ invoice_no: 101, total_minor: 500000 }),
    };

    const movementA: SyncPayload = {
      entityType: 'stock_movements',
      entityUuid: 'move-uuid-device-a-001',
      operation: 'create',
      payloadJson: JSON.stringify({ product_id: 1, type: 'sale', qty: -2 }),
    };

    // Device B creates another invoice offline
    const invoiceB: SyncPayload = {
      entityType: 'invoices',
      entityUuid: 'inv-uuid-device-b-002',
      operation: 'create',
      payloadJson: JSON.stringify({ invoice_no: 201, total_minor: 350000 }),
    };

    const movementB: SyncPayload = {
      entityType: 'stock_movements',
      entityUuid: 'move-uuid-device-b-002',
      operation: 'create',
      payloadJson: JSON.stringify({ product_id: 1, type: 'sale', qty: -1 }),
    };

    // Apply Device A's transactions to Device B
    engineB.applyRemoteChange(invoiceA);
    engineB.applyRemoteChange(movementA);

    // Apply Device B's transactions to Device A
    engineA.applyRemoteChange(invoiceB);
    engineA.applyRemoteChange(movementB);

    // Check Device A has both invoices
    const invoicesOnA = dbA.prepare('SELECT * FROM invoices ORDER BY invoice_no ASC').all();
    expect(invoicesOnA).toHaveLength(1); // invoiceB was merged into A

    // Also insert invoiceA into A locally
    dbA.prepare('INSERT INTO invoices (uuid, invoice_no, total_minor) VALUES (?, 101, 500000)').run(invoiceA.entityUuid);
    const allInvoicesA = dbA.prepare('SELECT * FROM invoices ORDER BY invoice_no ASC').all();
    expect(allInvoicesA).toHaveLength(2);
    expect(allInvoicesA.map((i: any) => i.uuid)).toEqual(['inv-uuid-device-a-001', 'inv-uuid-device-b-002']);

    // Check idempotency: applying duplicate invoiceA to Device B again must not duplicate row
    const duplicateApply = engineB.applyRemoteChange(invoiceA);
    expect(duplicateApply).toBe(false);

    const invoicesOnB = dbB.prepare('SELECT * FROM invoices WHERE uuid = ?').all(invoiceA.entityUuid);
    expect(invoicesOnB).toHaveLength(1);
  });
});
