// electron/services/paymentService.ts - Idempotent, Split & Credit Payments with Limit Guards
import type { SqlDatabase } from '../db/database';
import type { PaymentDetails } from '../../shared/types';
import log from 'electron-log';

export interface ProcessPaymentOptions {
  invoiceId: number;
  customerId: number;
  payment: PaymentDetails;
  idempotencyKey?: string;
  allowCreditOverdraft?: boolean;
}

export interface ProcessPaymentResult {
  success: boolean;
  paymentId?: number;
  isDuplicate?: boolean;
  balanceMinor?: number;
  error?: string;
}

export class PaymentService {
  constructor(private db: SqlDatabase) {}

  public processPayment(opts: ProcessPaymentOptions): ProcessPaymentResult {
    const { invoiceId, customerId, payment, idempotencyKey, allowCreditOverdraft = false } = opts;

    // 1. Idempotency Check (prevent accidental double submission)
    if (idempotencyKey) {
      const existing = this.db.prepare(
        'SELECT response_json FROM idempotency_keys WHERE key = ?'
      ).get(idempotencyKey) as any;

      if (existing) {
        log.info(`[PaymentService] Idempotent key hit for ${idempotencyKey} — returning cached result.`);
        const cached = JSON.parse(existing.response_json);
        return { ...cached, isDuplicate: true };
      }
    }

    const txn = this.db.transaction((): ProcessPaymentResult => {
      // 2. Fetch customer credit limit if credit payment or balance remaining
      const customer = this.db.prepare(
        'SELECT name, credit_limit_minor, current_balance_minor FROM customers WHERE id = ?'
      ).get(customerId) as any;

      if (!customer) {
        throw new Error(`Customer ID ${customerId} not found`);
      }

      const inv = this.db.prepare(
        'SELECT grand_total_minor, paid_minor, balance_minor FROM invoices WHERE id = ?'
      ).get(invoiceId) as any;

      if (!inv) {
        throw new Error(`Invoice ID ${invoiceId} not found`);
      }

      const paymentAmount = payment.amountMinor;
      const newPaid = (inv.paid_minor || 0) + paymentAmount;
      const newBalance = Math.max(0, inv.grand_total_minor - newPaid);

      // Check credit limit for customer credit portion
      if (newBalance > 0 || payment.method === 'credit') {
        const potentialBalance = (customer.current_balance_minor || 0) + (inv.balance_minor || 0);
        const creditLimit = customer.credit_limit_minor || 0;
        if (!allowCreditOverdraft && creditLimit > 0 && potentialBalance > creditLimit) {
          throw new Error(
            `Customer "${customer.name}" credit limit exceeded: Max Rs ${(creditLimit / 100).toLocaleString()}, requested balance Rs ${(potentialBalance / 100).toLocaleString()}`
          );
        }
      }

      // 3. Insert into payments table
      const stmt = this.db.prepare(`
        INSERT INTO payments (invoice_id, method, amount_minor, tendered_minor, change_minor, reference)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      const res = stmt.run(
        invoiceId,
        payment.method,
        paymentAmount,
        payment.cashTenderedMinor ?? null,
        payment.changeDueMinor ?? null,
        payment.reference ?? null
      );
      const paymentId = Number(res.lastInsertRowid);

      // 4. Update invoice paid & balance
      this.db.prepare(`
        UPDATE invoices
        SET paid_minor = ?, balance_minor = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(newPaid, newBalance, invoiceId);

      // 5. If cash, add to cash_book
      if (payment.method === 'cash') {
        this.db.prepare(`
          INSERT INTO cash_book (type, amount_minor, category, note)
          VALUES ('in', ?, 'Customer Sale Payment', ?)
        `).run(paymentAmount, `Invoice #${invoiceId}`);
      }

      const result: ProcessPaymentResult = {
        success: true,
        paymentId,
        balanceMinor: newBalance,
      };

      // 6. Record idempotency key if provided
      if (idempotencyKey) {
        this.db.prepare(`
          INSERT INTO idempotency_keys (key, resource_type, resource_id, response_json)
          VALUES (?, 'payment', ?, ?)
        `).run(idempotencyKey, String(paymentId), JSON.stringify(result));
      }

      return result;
    });

    return txn();
  }
}

export function createPaymentService(db: SqlDatabase) {
  return new PaymentService(db);
}
