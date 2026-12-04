// electron/services/cashService.ts - Cash book, register session X/Z reports
import type { SqlDatabase } from '../db/database';

export class CashService {
  constructor(private db: SqlDatabase) {}

  public recordCashIn(amountMinor: number, category: string, note?: string, shiftId?: number): number {
    const info = this.db.prepare(`
      INSERT INTO cash_book (type, amount_minor, category, note, shift_id)
      VALUES ('in', ?, ?, ?, ?)
    `).run(amountMinor, category, note ?? null, shiftId ?? null);
    return Number(info.lastInsertRowid);
  }

  public recordCashOut(amountMinor: number, category: string, note?: string, shiftId?: number): number {
    const info = this.db.prepare(`
      INSERT INTO cash_book (type, amount_minor, category, note, shift_id)
      VALUES ('out', ?, ?, ?, ?)
    `).run(amountMinor, category, note ?? null, shiftId ?? null);
    return Number(info.lastInsertRowid);
  }

  public getCashBook(limit = 100, shiftId?: number) {
    if (shiftId) {
      return this.db.prepare(
        'SELECT * FROM cash_book WHERE shift_id = ? ORDER BY id DESC LIMIT ?'
      ).all(shiftId, limit);
    }
    return this.db.prepare('SELECT * FROM cash_book ORDER BY id DESC LIMIT ?').all(limit);
  }

  public getXReport(sessionId: number) {
    const session = this.db.prepare('SELECT * FROM register_sessions WHERE id = ?').get(sessionId) as any;
    const sales = this.db.prepare(`
      SELECT COUNT(*) as invoice_count, COALESCE(SUM(grand_total_minor),0) as total_sales,
             COALESCE(SUM(paid_minor),0) as total_collected, COALESCE(SUM(balance_minor),0) as total_credit
      FROM invoices WHERE register_session_id = ? AND status = 'completed'
    `).get(sessionId) as any;
    const cashIn = this.db.prepare(`
      SELECT COALESCE(SUM(amount_minor),0) as total FROM cash_book WHERE shift_id = ? AND type = 'in'
    `).get(sessionId) as any;
    const cashOut = this.db.prepare(`
      SELECT COALESCE(SUM(amount_minor),0) as total FROM cash_book WHERE shift_id = ? AND type = 'out'
    `).get(sessionId) as any;
    const returns = this.db.prepare(`
      SELECT COUNT(*) as count, COALESCE(SUM(total_refund_minor),0) as total
      FROM sales_returns WHERE created_at >= (SELECT opened_at FROM register_sessions WHERE id = ?)
    `).get(sessionId) as any;

    return {
      session,
      invoiceCount: sales?.invoice_count ?? 0,
      totalSalesMinor: sales?.total_sales ?? 0,
      totalCollectedMinor: sales?.total_collected ?? 0,
      totalCreditMinor: sales?.total_credit ?? 0,
      totalCashInMinor: cashIn?.total ?? 0,
      totalCashOutMinor: cashOut?.total ?? 0,
      netCashMinor: (cashIn?.total ?? 0) - (cashOut?.total ?? 0),
      returnsCount: returns?.count ?? 0,
      returnsMinor: returns?.total ?? 0,
      reportType: 'X',
    };
  }

  public getZReport(sessionId: number, closingCashMinor: number) {
    const xReport = this.getXReport(sessionId);
    const session = xReport.session as any;
    const expectedCash = (session?.opening_cash_minor ?? 0) + xReport.netCashMinor;
    const difference = closingCashMinor - expectedCash;
    return {
      ...xReport,
      openingCashMinor: session?.opening_cash_minor ?? 0,
      closingCashMinor,
      expectedCashMinor: expectedCash,
      differenceMinor: difference,
      reportType: 'Z',
    };
  }
}

export function createCashService(db: SqlDatabase) {
  return new CashService(db);
}
