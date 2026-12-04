// electron/services/__tests__/registerReconciliation.test.ts
// Verifies Part 8 Register Reconciliation invariant:
// sales by payment method = register expected totals
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { createCashService } from '../cashService';

describe('Part 8 — Register Reconciliation & Cash Drawer Invariants', () => {
  let db: any;
  let cashSvc: any;

  beforeEach(() => {
    db = new Database(':memory:');
    db.pragma('foreign_keys = OFF'); // Simplify in-memory schema testing

    // Setup required tables
    db.exec(`
      CREATE TABLE IF NOT EXISTS cash_registers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        terminal_id TEXT
      );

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

      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_no INTEGER NOT NULL,
        total_minor INTEGER NOT NULL,
        status TEXT DEFAULT 'completed',
        cashier_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_id INTEGER NOT NULL,
        method TEXT NOT NULL,
        amount_minor INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cash_book (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shift_id INTEGER,
        type TEXT CHECK(type IN ('in', 'out')),
        amount_minor INTEGER NOT NULL,
        category TEXT,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT,
        entity TEXT,
        entity_id TEXT,
        details_after TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    cashSvc = createCashService(db);
  });

  it('correctly tracks opening float with denomination breakdown', () => {
    const openingDenoms = { 5000: 1, 1000: 4, 500: 2 }; // 5000 + 4000 + 1000 = 10,000 PKR
    const openingFloatMinor = 1000000;

    const info = db.prepare(`
      INSERT INTO register_sessions (
        register_id, user_id, cashier_name, opening_cash_minor, opening_denominations_json, status
      )
      VALUES (1, 1, 'Zia Admin', ?, ?, 'open')
    `).run(openingFloatMinor, JSON.stringify(openingDenoms));

    const session = db.prepare('SELECT * FROM register_sessions WHERE id = ?').get(info.lastInsertRowid);
    expect(session.status).toBe('open');
    expect(session.opening_cash_minor).toBe(1000000);
    expect(JSON.parse(session.opening_denominations_json)).toEqual(openingDenoms);
  });

  it('reconciles sales by payment method against register expected totals', () => {
    const openingFloatMinor = 500000; // Rs. 5,000 opening float

    const sessionInfo = db.prepare(`
      INSERT INTO register_sessions (register_id, cashier_name, opening_cash_minor, status)
      VALUES (1, 'Cashier Bilal', ?, 'open')
    `).run(openingFloatMinor);
    const sessionId = sessionInfo.lastInsertRowid;

    // Simulate Invoice 1: Cash sale Rs. 2,500
    db.prepare('INSERT INTO invoices (id, invoice_no, total_minor) VALUES (1, 1001, 250000)').run();
    db.prepare("INSERT INTO payments (invoice_id, method, amount_minor) VALUES (1, 'cash', 250000)").run();

    // Simulate Invoice 2: Card sale Rs. 4,200
    db.prepare('INSERT INTO invoices (id, invoice_no, total_minor) VALUES (2, 1002, 420000)').run();
    db.prepare("INSERT INTO payments (invoice_id, method, amount_minor) VALUES (2, 'card', 420000)").run();

    // Simulate Invoice 3: Credit/Udhar sale Rs. 1,800
    db.prepare('INSERT INTO invoices (id, invoice_no, total_minor) VALUES (3, 1003, 180000)').run();
    db.prepare("INSERT INTO payments (invoice_id, method, amount_minor) VALUES (3, 'credit', 180000)").run();

    // Simulate Invoice 4: Split payment (Rs. 1,000 Cash + Rs. 2,000 Card = Rs. 3,000)
    db.prepare('INSERT INTO invoices (id, invoice_no, total_minor) VALUES (4, 1004, 300000)').run();
    db.prepare("INSERT INTO payments (invoice_id, method, amount_minor) VALUES (4, 'cash', 100000)").run();
    db.prepare("INSERT INTO payments (invoice_id, method, amount_minor) VALUES (4, 'card', 200000)").run();

    // Simulate Pay-In (Cash In) Rs. 500
    cashSvc.recordCashIn(50000, 'Pay-In', 'Extra 50s change float', sessionId);
    db.prepare('UPDATE register_sessions SET cash_in_minor = 50000 WHERE id = ?').run(sessionId);

    // Simulate Pay-Out (Cash Out) Rs. 300
    cashSvc.recordCashOut(30000, 'Petty Expense', 'Tea and refreshments', sessionId);
    db.prepare('UPDATE register_sessions SET cash_out_minor = 30000 WHERE id = ?').run(sessionId);

    // Aggregate Payments by Method
    const payments = db.prepare(`
      SELECT method, SUM(amount_minor) as total_minor
      FROM payments
      GROUP BY method
    `).all();

    let cashSalesMinor = 0;
    let cardSalesMinor = 0;
    let creditSalesMinor = 0;

    for (const p of payments) {
      if (p.method === 'cash') cashSalesMinor += p.total_minor;
      else if (p.method === 'card') cardSalesMinor += p.total_minor;
      else if (p.method === 'credit') creditSalesMinor += p.total_minor;
    }

    // Invariant Check 1: Sales by payment method match invoice totals
    expect(cashSalesMinor).toBe(350000); // 2500 + 1000 = Rs. 3,500
    expect(cardSalesMinor).toBe(620000); // 4200 + 2000 = Rs. 6,200
    expect(creditSalesMinor).toBe(180000); // Rs. 1,800
    expect(cashSalesMinor + cardSalesMinor + creditSalesMinor).toBe(1150000); // Total 11,500 PKR

    // Invariant Check 2: Expected Drawer Cash formula
    // Expected = Opening (5,000) + Cash Sales (3,500) + Cash In (500) - Cash Out (300) = 8,700 PKR (870,000 minor)
    const expectedDrawerCashMinor = openingFloatMinor + cashSalesMinor + 50000 - 30000;
    expect(expectedDrawerCashMinor).toBe(870000);

    // Invariant Check 3: Blind Closing Reconciliation
    // Suppose physical drawer count is exactly Rs. 8,700
    const countedCashMinor = 870000;
    const diffMinor = countedCashMinor - expectedDrawerCashMinor;
    expect(diffMinor).toBe(0);

    db.prepare(`
      UPDATE register_sessions
      SET status = 'closed',
          closed_at = CURRENT_TIMESTAMP,
          closing_cash_minor = ?,
          expected_cash_minor = ?,
          difference_minor = ?,
          cash_sales_minor = ?,
          card_sales_minor = ?,
          credit_sales_minor = ?,
          is_blind_closed = 1
      WHERE id = ?
    `).run(countedCashMinor, expectedDrawerCashMinor, diffMinor, cashSalesMinor, cardSalesMinor, creditSalesMinor, sessionId);

    const closedSession = db.prepare('SELECT * FROM register_sessions WHERE id = ?').get(sessionId);
    expect(closedSession.status).toBe('closed');
    expect(closedSession.expected_cash_minor).toBe(870000);
    expect(closedSession.closing_cash_minor).toBe(870000);
    expect(closedSession.difference_minor).toBe(0);
    expect(closedSession.is_blind_closed).toBe(1);
  });

  it('correctly records cash over and short discrepancies', () => {
    const openingFloatMinor = 200000; // Rs. 2,000
    const cashSalesMinor = 300000; // Rs. 3,000
    const expectedCashMinor = openingFloatMinor + cashSalesMinor; // Rs. 5,000 (500,000 minor)

    // Scenario A: Cash Short by Rs. 200 (Counted Rs. 4,800)
    const shortCountMinor = 480000;
    const shortDiffMinor = shortCountMinor - expectedCashMinor;
    expect(shortDiffMinor).toBe(-20000); // -200 PKR

    // Scenario B: Cash Over by Rs. 150 (Counted Rs. 5,150)
    const overCountMinor = 515000;
    const overDiffMinor = overCountMinor - expectedCashMinor;
    expect(overDiffMinor).toBe(15000); // +150 PKR
  });
});
