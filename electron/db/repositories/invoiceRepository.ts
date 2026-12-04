// electron/db/repositories/invoiceRepository.ts
import type { SqlDatabase } from '../database';
import type { Invoice, InvoiceItem, PaymentDetails } from '../../../shared/types';

export class InvoiceRepository {
  constructor(private readonly db: SqlDatabase) {}

  getNextInvoiceNo(series = 'INV'): number {
    const counter = this.db.prepare(
      'SELECT next_no FROM invoice_counters WHERE series = ?'
    ).get(series) as { next_no: number } | undefined;
    return counter?.next_no ?? 1;
  }

  incrementCounter(series = 'INV'): number {
    const current = this.getNextInvoiceNo(series);
    const exists = this.db.prepare(
      'SELECT 1 FROM invoice_counters WHERE series = ?'
    ).get(series);
    if (exists) {
      this.db.prepare(
        'UPDATE invoice_counters SET next_no = next_no + 1 WHERE series = ?'
      ).run(series);
    } else {
      this.db.prepare(
        'INSERT INTO invoice_counters (series, next_no) VALUES (?, ?)'
      ).run(series, current + 1);
    }
    return current;
  }

  getById(id: number): (Invoice & { items: InvoiceItem[] }) | null {
    const inv = this.db.prepare(`
      SELECT i.*, c.name as customer_name
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.id = ?
    `).get(id) as any;
    if (!inv) return null;
    const items = this.db.prepare(
      'SELECT * FROM invoice_items WHERE invoice_id = ?'
    ).all(id) as InvoiceItem[];
    return { ...inv, items };
  }

  getRecent(limit = 30): Invoice[] {
    return this.db.prepare(`
      SELECT i.*, c.name as customer_name
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.deleted_at IS NULL
      ORDER BY i.id DESC
      LIMIT ?
    `).all(limit) as Invoice[];
  }

  getByDateRange(from: string, to: string): Invoice[] {
    return this.db.prepare(`
      SELECT i.*, c.name as customer_name
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.date BETWEEN ? AND ? AND i.deleted_at IS NULL
      ORDER BY i.date DESC
    `).all(from, to) as Invoice[];
  }

  insertHeader(inv: Omit<Invoice, 'id' | 'items' | 'createdAt'>): number {
    const cols = (this.db.prepare('PRAGMA table_info(invoices)').all() as any[]).map((c: any) => c.name);
    const hasCashReceived = cols.includes('cash_received_minor');

    const cashReceivedMinor = inv.cashReceivedMinor ?? (inv as any).cash_received_minor ?? inv.paidMinor ?? inv.grandTotalMinor;
    const changeReturnedMinor = inv.changeReturnedMinor ?? (inv as any).change_returned_minor ?? 0;
    const paymentMethod = inv.paymentMethod || inv.paymentType || 'cash';

    let info: any;
    if (hasCashReceived) {
      info = this.db.prepare(`
        INSERT INTO invoices (
          invoice_no, series, date, customer_id, status,
          total_qty, sub_total_minor, discount_minor,
          tax_rate_percent, tax_minor, grand_total_minor,
          paid_minor, balance_minor, payment_type,
          user_id, register_session_id, notes,
          cash_received_minor, change_returned_minor,
          cash_received, change_returned, payment_method
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `).run(
        inv.invoiceNo,
        inv.series ?? 'INV',
        inv.date ?? new Date().toISOString(),
        inv.customerId,
        inv.status ?? 'completed',
        inv.totalQty,
        inv.subTotalMinor,
        inv.discountMinor ?? 0,
        inv.taxRatePercent ?? 0,
        inv.taxMinor ?? 0,
        inv.grandTotalMinor,
        inv.paidMinor ?? inv.grandTotalMinor,
        inv.balanceMinor ?? 0,
        inv.paymentType ?? 'cash',
        inv.userId ?? null,
        inv.registerSessionId ?? null,
        inv.notes ?? null,
        cashReceivedMinor,
        changeReturnedMinor,
        Math.round(cashReceivedMinor / 100),
        Math.round(changeReturnedMinor / 100),
        paymentMethod
      );
    } else {
      info = this.db.prepare(`
        INSERT INTO invoices (
          invoice_no, series, date, customer_id, status,
          total_qty, sub_total_minor, discount_minor,
          tax_rate_percent, tax_minor, grand_total_minor,
          paid_minor, balance_minor, payment_type,
          user_id, register_session_id, notes
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `).run(
        inv.invoiceNo,
        inv.series ?? 'INV',
        inv.date ?? new Date().toISOString(),
        inv.customerId,
        inv.status ?? 'completed',
        inv.totalQty,
        inv.subTotalMinor,
        inv.discountMinor ?? 0,
        inv.taxRatePercent ?? 0,
        inv.taxMinor ?? 0,
        inv.grandTotalMinor,
        inv.paidMinor ?? inv.grandTotalMinor,
        inv.balanceMinor ?? 0,
        inv.paymentType ?? 'cash',
        inv.userId ?? null,
        inv.registerSessionId ?? null,
        inv.notes ?? null
      );
    }
    return Number(info.lastInsertRowid);
  }

  insertItem(invoiceId: number, item: InvoiceItem): void {
    this.db.prepare(`
      INSERT INTO invoice_items
        (invoice_id, product_id, description, qty, rate_minor, cost_minor,
         line_discount_minor, line_tax_minor, line_total_minor)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(
      invoiceId,
      item.productId,
      item.description,
      item.qty,
      item.rateMinor,
      item.costMinor ?? 0,
      item.lineDiscountMinor ?? 0,
      item.lineTaxMinor ?? 0,
      item.lineTotalMinor
    );
  }

  insertPayment(invoiceId: number, payment: PaymentDetails): void {
    this.db.prepare(`
      INSERT INTO payments (invoice_id, method, amount_minor, tendered_minor, change_minor, reference)
      VALUES (?,?,?,?,?,?)
    `).run(
      invoiceId,
      payment.method,
      payment.amountMinor,
      payment.cashTenderedMinor ?? payment.amountMinor,
      payment.changeDueMinor ?? 0,
      payment.reference ?? null
    );
  }

  voidInvoice(id: number, reason: string): void {
    this.db.prepare(`
      UPDATE invoices
      SET status = 'void', notes = notes || ' | Voided: ' || ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(reason, id);
  }

  getDailySummary(date: string): { totalSales: number; totalQty: number; totalPaid: number } {
    const row = this.db.prepare(`
      SELECT
        COALESCE(SUM(grand_total_minor), 0) as totalSales,
        COALESCE(SUM(total_qty), 0)         as totalQty,
        COALESCE(SUM(paid_minor), 0)        as totalPaid
      FROM invoices
      WHERE date(date) = date(?) AND status = 'completed' AND deleted_at IS NULL
    `).get(date) as any;
    return {
      totalSales: row?.totalSales ?? 0,
      totalQty: row?.totalQty ?? 0,
      totalPaid: row?.totalPaid ?? 0,
    };
  }
}
