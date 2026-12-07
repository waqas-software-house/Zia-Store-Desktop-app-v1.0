// electron/services/__tests__/invoiceService.test.ts
// Tests run in Node.js using better-sqlite3 directly (no Electron dependency)

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { createInvoiceService } from '../invoiceService';
import { createStockService } from '../stockService';
import type { SqlDatabase } from '../../db/database';

// ─── helpers ──────────────────────────────────────────────────────────────────

function buildTestDb(): SqlDatabase {
  const db = new Database(':memory:') as unknown as SqlDatabase;
  db.pragma('foreign_keys = ON');

  // Minimal schema (mirrors 001_init.sql tables we need)
  db.exec(`
    CREATE TABLE categories (id INTEGER PRIMARY KEY, name TEXT NOT NULL, color TEXT, sort_order INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, deleted_at DATETIME, device_id TEXT, sync_state TEXT DEFAULT 'synced');
    CREATE TABLE products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      sku TEXT UNIQUE NOT NULL, barcode TEXT,
      name TEXT NOT NULL, name_alt TEXT,
      category_id INTEGER NOT NULL, brand_id INTEGER, unit_id INTEGER,
      cost_minor INTEGER NOT NULL DEFAULT 0,
      sale_price_minor INTEGER NOT NULL DEFAULT 0,
      min_price_minor INTEGER DEFAULT 0,
      tax_rate_percent REAL DEFAULT 0,
      track_stock INTEGER DEFAULT 1,
      current_stock REAL DEFAULT 0,
      reorder_level REAL DEFAULT 5,
      is_active INTEGER DEFAULT 1,
      image TEXT, image_path TEXT, thumb_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME, device_id TEXT, sync_state TEXT DEFAULT 'synced'
    );
    CREATE TABLE stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      product_id INTEGER NOT NULL, type TEXT NOT NULL, qty REAL NOT NULL,
      cost_minor INTEGER NOT NULL DEFAULT 0,
      ref_type TEXT, ref_id TEXT, user_id INTEGER, notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      name TEXT NOT NULL, father_name TEXT, cnic_no TEXT, cnic_front_image TEXT, cnic_back_image TEXT,
      photo_path TEXT, dob DATE, phone TEXT, whatsapp TEXT, address TEXT,
      guarantor_name TEXT, guarantor_phone TEXT,
      credit_limit_minor INTEGER DEFAULT 0, due_days INTEGER DEFAULT 30,
      opening_balance_minor INTEGER DEFAULT 0,
      current_balance_minor INTEGER DEFAULT 0,
      tax_status TEXT DEFAULT 'Non-Filer',
      price_tier TEXT, notes TEXT, is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME, device_id TEXT, sync_state TEXT DEFAULT 'synced'
    );
    CREATE TABLE invoice_counters (series TEXT PRIMARY KEY, next_no INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      invoice_no INTEGER NOT NULL, series TEXT NOT NULL DEFAULT 'INV',
      date DATETIME DEFAULT CURRENT_TIMESTAMP, customer_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'completed', total_qty REAL NOT NULL,
      sub_total_minor INTEGER NOT NULL, discount_minor INTEGER NOT NULL DEFAULT 0,
      tax_rate_percent REAL NOT NULL DEFAULT 0, tax_minor INTEGER NOT NULL DEFAULT 0,
      grand_total_minor INTEGER NOT NULL, paid_minor INTEGER NOT NULL DEFAULT 0,
      balance_minor INTEGER NOT NULL DEFAULT 0, payment_type TEXT NOT NULL DEFAULT 'cash',
      user_id INTEGER, register_session_id INTEGER, notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME, device_id TEXT, sync_state TEXT DEFAULT 'synced'
    );
    CREATE TABLE invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      invoice_id INTEGER NOT NULL, product_id INTEGER NOT NULL,
      description TEXT NOT NULL, qty REAL NOT NULL,
      rate_minor INTEGER NOT NULL, cost_minor INTEGER NOT NULL DEFAULT 0,
      line_discount_minor INTEGER NOT NULL DEFAULT 0,
      line_tax_minor INTEGER NOT NULL DEFAULT 0,
      line_total_minor INTEGER NOT NULL
    );
    CREATE TABLE payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      invoice_id INTEGER NOT NULL, method TEXT NOT NULL,
      amount_minor INTEGER NOT NULL, tendered_minor INTEGER, change_minor INTEGER,
      reference TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE ledger_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      party_type TEXT NOT NULL, party_id INTEGER NOT NULL,
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      debit_minor INTEGER DEFAULT 0, credit_minor INTEGER DEFAULT 0,
      balance_after_minor INTEGER NOT NULL,
      ref_type TEXT, ref_id TEXT, description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE cash_book (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL, amount_minor INTEGER NOT NULL,
      category TEXT NOT NULL, note TEXT, shift_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER, action TEXT NOT NULL, entity TEXT NOT NULL,
      entity_id TEXT, details_before TEXT, details_after TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE sales_returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      return_no TEXT UNIQUE NOT NULL, invoice_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL, total_refund_minor INTEGER NOT NULL,
      reason TEXT, user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME, device_id TEXT, sync_state TEXT DEFAULT 'synced'
    );
    CREATE TABLE sales_return_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      return_id INTEGER NOT NULL, product_id INTEGER NOT NULL,
      qty REAL NOT NULL, rate_minor INTEGER NOT NULL,
      refund_minor INTEGER NOT NULL, restock_item INTEGER DEFAULT 1
    );
  `);

  // Seed baseline data
  db.prepare("INSERT INTO categories (id, name) VALUES (1, 'General')").run();
  db.prepare(`
    INSERT INTO customers (id, name, tax_status, credit_limit_minor, current_balance_minor)
    VALUES (1, 'CASH SALE', 'Non-Filer', 0, 0)
  `).run();
  db.prepare(`
    INSERT INTO customers (id, name, tax_status, credit_limit_minor, current_balance_minor)
    VALUES (2, 'Ahmad Khan', 'Filer', 50000000, 0)
  `).run();
  db.prepare("INSERT INTO invoice_counters (series, next_no) VALUES ('INV', 1)").run();

  // Demo products
  db.prepare(`
    INSERT INTO products (id, sku, barcode, name, category_id, cost_minor, sale_price_minor, current_stock, track_stock)
    VALUES
      (1, 'P001', '1001', 'Pepsi 500ml', 1, 8000, 10000, 100, 1),
      (2, 'P002', '1002', 'Gold Leaf Cigarettes', 1, 48000, 55000, 50, 1),
      (3, 'P003', '1003', 'Surf Excel 1kg', 1, 55000, 65000, 30, 1)
  `).run();

  return db;
}

// ─── tests ────────────────────────────────────────────────────────────────────

describe('invoiceService.complete()', () => {
  let db: SqlDatabase;
  let invoiceSvc: ReturnType<typeof createInvoiceService>;

  beforeEach(() => {
    db = buildTestDb();
    invoiceSvc = createInvoiceService(db);
  });

  it('returns the original invoice when a checkout request is retried', () => {
    db.exec(`CREATE TABLE invoice_requests (
      request_id TEXT PRIMARY KEY, payload_hash TEXT NOT NULL,
      invoice_id INTEGER NOT NULL, invoice_no INTEGER NOT NULL
    )`);
    const payload = {
      requestId: 'terminal-001-sale-001',
      invoice: {
        series: 'INV', date: '2026-12-07T00:00:00Z', customerId: 1,
        status: 'completed' as const, paymentType: 'cash' as const,
        items: [{ productId: 1, description: 'Pepsi 500ml', qty: 1,
          rateMinor: 10000, costMinor: 8000, lineDiscountMinor: 0,
          lineTaxMinor: 0, lineTotalMinor: 10000 }],
        totalQty: 1, subTotalMinor: 10000, discountMinor: 0,
        taxRatePercent: 0, taxMinor: 0, grandTotalMinor: 10000,
        paidMinor: 10000, balanceMinor: 0,
      },
    };
    const first = invoiceSvc.complete(payload);
    expect(invoiceSvc.complete(payload)).toEqual(first);
    expect((db.prepare('SELECT COUNT(*) AS n FROM invoices').get() as any).n).toBe(1);
    expect((db.prepare('SELECT COUNT(*) AS n FROM stock_movements').get() as any).n).toBe(1);
    expect((db.prepare('SELECT current_stock FROM products WHERE id = 1').get() as any).current_stock).toBe(99);
    expect(() => invoiceSvc.complete({ ...payload, invoice: { ...payload.invoice, notes: 'changed' } }))
      .toThrow(/request ID.*different/i);
  });

  // 1. Basic invoice totals
  it('calculates totals correctly: line_total = qty × rate − line_discount', () => {
    const { invoiceId, invoiceNo } = invoiceSvc.complete({
      invoice: {
        series: 'INV',
        date: new Date().toISOString(),
        customerId: 1,
        status: 'completed',
        paymentType: 'cash',
        items: [
          { productId: 1, description: 'Pepsi 500ml', qty: 3, rateMinor: 10000, costMinor: 8000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 30000 },
          { productId: 2, description: 'Gold Leaf', qty: 2, rateMinor: 55000, costMinor: 48000, lineDiscountMinor: 5000, lineTaxMinor: 0, lineTotalMinor: 105000 },
        ],
        totalQty: 5,
        subTotalMinor: 135000,
        discountMinor: 0,
        taxRatePercent: 0,
        taxMinor: 0,
        grandTotalMinor: 135000,
        paidMinor: 135000,
        balanceMinor: 0,
      },
    });

    expect(invoiceId).toBe(1);
    expect(invoiceNo).toBe(1);

    const inv = db.prepare('SELECT * FROM invoices WHERE id = 1').get() as any;
    expect(inv.grand_total_minor).toBe(135000);
    // sub_total = raw sum(qty * rate) = 30000 + 110000 = 140000; line discount of 5000 gives grand 135000
    expect(inv.sub_total_minor).toBe(140000);
    expect(inv.balance_minor).toBe(0);
  });

  // 2. Invoice with header-level discount
  it('applies header discount correctly', () => {
    invoiceSvc.complete({
      invoice: {
        series: 'INV',
        date: new Date().toISOString(),
        customerId: 1,
        status: 'completed',
        paymentType: 'cash',
        items: [
          { productId: 1, description: 'Pepsi 500ml', qty: 10, rateMinor: 10000, costMinor: 8000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 100000 },
        ],
        totalQty: 10,
        subTotalMinor: 100000,
        discountMinor: 10000,
        taxRatePercent: 0,
        taxMinor: 0,
        grandTotalMinor: 90000,
        paidMinor: 90000,
        balanceMinor: 0,
      },
    });

    const inv = db.prepare('SELECT * FROM invoices WHERE invoice_no = 1').get() as any;
    expect(inv.discount_minor).toBe(10000);
    expect(inv.grand_total_minor).toBe(90000);
  });

  // 3. Partial payment → credit sale
  it('records balance correctly for partial payment', () => {
    invoiceSvc.complete({
      invoice: {
        series: 'INV',
        date: new Date().toISOString(),
        customerId: 2,
        status: 'completed',
        paymentType: 'split',
        items: [
          { productId: 3, description: 'Surf Excel', qty: 1, rateMinor: 65000, costMinor: 55000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 65000 },
        ],
        totalQty: 1,
        subTotalMinor: 65000,
        discountMinor: 0,
        taxRatePercent: 0,
        taxMinor: 0,
        grandTotalMinor: 65000,
        paidMinor: 30000,
        balanceMinor: 35000,
      },
      payment: { method: 'cash', amountMinor: 30000, cashTenderedMinor: 30000, changeDueMinor: 0 },
    });

    const inv = db.prepare('SELECT * FROM invoices WHERE invoice_no = 1').get() as any;
    expect(inv.paid_minor).toBe(30000);
    expect(inv.balance_minor).toBe(35000);

    // Customer balance should be updated
    const cust = db.prepare('SELECT current_balance_minor FROM customers WHERE id = 2').get() as any;
    expect(cust.current_balance_minor).toBe(35000);

    // Ledger entry created
    const ledger = db.prepare("SELECT * FROM ledger_entries WHERE party_type = 'customer' AND party_id = 2").get() as any;
    expect(ledger.debit_minor).toBe(65000);
    expect(ledger.credit_minor).toBe(30000);
    expect(ledger.balance_after_minor).toBe(35000);
  });

  // 4. Credit (fully unpaid) sale
  it('handles full credit sale with zero payment', () => {
    invoiceSvc.complete({
      invoice: {
        series: 'INV',
        date: new Date().toISOString(),
        customerId: 2,
        status: 'completed',
        paymentType: 'credit',
        items: [
          { productId: 1, description: 'Pepsi 500ml', qty: 5, rateMinor: 10000, costMinor: 8000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 50000 },
        ],
        totalQty: 5,
        subTotalMinor: 50000,
        discountMinor: 0,
        taxRatePercent: 0,
        taxMinor: 0,
        grandTotalMinor: 50000,
        paidMinor: 0,
        balanceMinor: 50000,
      },
    });

    const inv = db.prepare('SELECT * FROM invoices WHERE invoice_no = 1').get() as any;
    expect(inv.paid_minor).toBe(0);
    expect(inv.balance_minor).toBe(50000);
    expect(inv.payment_type).toBe('credit');
  });

  // 5. Stock is decremented on sale
  it('decrements product stock after sale', () => {
    invoiceSvc.complete({
      invoice: {
        series: 'INV',
        date: new Date().toISOString(),
        customerId: 1,
        status: 'completed',
        paymentType: 'cash',
        items: [
          { productId: 1, description: 'Pepsi 500ml', qty: 5, rateMinor: 10000, costMinor: 8000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 50000 },
        ],
        totalQty: 5,
        subTotalMinor: 50000,
        discountMinor: 0,
        taxRatePercent: 0,
        taxMinor: 0,
        grandTotalMinor: 50000,
        paidMinor: 50000,
        balanceMinor: 0,
      },
    });

    const product = db.prepare('SELECT current_stock FROM products WHERE id = 1').get() as any;
    expect(product.current_stock).toBe(95); // 100 - 5
  });

  // 6. Sales return → restocks product
  it('restores stock on sales return', () => {
    // First sell 3 units
    const { invoiceId } = invoiceSvc.complete({
      invoice: {
        series: 'INV',
        date: new Date().toISOString(),
        customerId: 1,
        status: 'completed',
        paymentType: 'cash',
        items: [
          { productId: 2, description: 'Gold Leaf', qty: 3, rateMinor: 55000, costMinor: 48000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 165000 },
        ],
        totalQty: 3,
        subTotalMinor: 165000,
        discountMinor: 0,
        taxRatePercent: 0,
        taxMinor: 0,
        grandTotalMinor: 165000,
        paidMinor: 165000,
        balanceMinor: 0,
      },
    });

    const afterSale = db.prepare('SELECT current_stock FROM products WHERE id = 2').get() as any;
    expect(afterSale.current_stock).toBe(47); // 50 - 3

    // Now return 2 units
    const { returnNo } = invoiceSvc.processReturn({
      invoiceId,
      customerId: 1,
      reason: 'Damaged goods',
      items: [
        { productId: 2, qty: 2, rateMinor: 55000, refundMinor: 110000, restockItem: true },
      ],
    });

    expect(returnNo).toMatch(/^RTN-\d+$/);

    const afterReturn = db.prepare('SELECT current_stock FROM products WHERE id = 2').get() as any;
    expect(afterReturn.current_stock).toBe(49); // 47 + 2
  });

  // 7. Negative stock policy enforced
  it('throws error when negative stock is not allowed', () => {
    const stockSvc = createStockService(db);
    expect(() => {
      stockSvc.adjust({
        productId: 1,
        qtyChange: -999,
        type: 'sale',
        costMinor: 8000,
        refType: 'invoice',
        refId: '1',
        allowNegativeStock: false,
      });
    }).toThrow(/Insufficient stock/);
  });

  // 8. Negative stock allowed when flag is set
  it('allows negative stock when explicitly permitted', () => {
    const stockSvc = createStockService(db);
    const result = stockSvc.adjust({
      productId: 1,
      qtyChange: -999,
      type: 'sale',
      costMinor: 8000,
      refType: 'invoice',
      refId: '1',
      allowNegativeStock: true,
    });
    expect(result.success).toBe(true);
    expect(result.newStock).toBe(-899); // 100 - 999
  });

  // 9. Invoice total mismatch throws
  it('rejects invoice if grand total does not match items', () => {
    expect(() => {
      invoiceSvc.complete({
        invoice: {
          series: 'INV',
          date: new Date().toISOString(),
          customerId: 1,
          status: 'completed',
          paymentType: 'cash',
          items: [
            { productId: 1, description: 'Pepsi 500ml', qty: 1, rateMinor: 10000, costMinor: 8000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 10000 },
          ],
          totalQty: 1,
          subTotalMinor: 10000,
          discountMinor: 0,
          taxRatePercent: 0,
          taxMinor: 0,
          grandTotalMinor: 99999, // deliberately wrong
          paidMinor: 99999,
          balanceMinor: 0,
        },
      });
    }).toThrow(/total mismatch/);
  });

  // 10. Cash book gets an entry for each cash payment
  it('writes cash book entry for cash payments', () => {
    invoiceSvc.complete({
      invoice: {
        series: 'INV',
        date: new Date().toISOString(),
        customerId: 1,
        status: 'completed',
        paymentType: 'cash',
        items: [
          { productId: 1, description: 'Pepsi 500ml', qty: 1, rateMinor: 10000, costMinor: 8000, lineDiscountMinor: 0, lineTaxMinor: 0, lineTotalMinor: 10000 },
        ],
        totalQty: 1,
        subTotalMinor: 10000,
        discountMinor: 0,
        taxRatePercent: 0,
        taxMinor: 0,
        grandTotalMinor: 10000,
        paidMinor: 10000,
        balanceMinor: 0,
      },
      payment: { method: 'cash', amountMinor: 10000, cashTenderedMinor: 10000, changeDueMinor: 0 },
    });

    const cashEntry = db.prepare("SELECT * FROM cash_book WHERE type = 'in'").get() as any;
    expect(cashEntry.amount_minor).toBe(10000);
    expect(cashEntry.category).toBe('Sales');
  });
});
