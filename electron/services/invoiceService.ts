// electron/services/invoiceService.ts
// invoiceService.complete() — one atomic transaction for:
//   stock decrement, invoice + items insert, payment record, ledger update, cash book, audit log
import { createHash } from 'node:crypto';
import type { SqlDatabase } from '../db/database';
import { InvoiceRepository } from '../db/repositories/invoiceRepository';
import { CustomerRepository } from '../db/repositories/customerRepository';
import { ProductRepository } from '../db/repositories/productRepository';
import { createStockService } from './stockService';
import { calculateInvoiceTotals } from '../../shared/money';
import type { Invoice, PaymentDetails } from '../../shared/types';

export interface CompleteInvoicePayload {
  /** Reuse on retry after timeout; never reuse for a different checkout. */
  requestId?: string;
  invoice: Omit<Invoice, 'id' | 'invoiceNo' | 'createdAt'>;
  payment?: PaymentDetails;
  allowNegativeStock?: boolean;
}

export interface CompleteInvoiceResult {
  invoiceId: number;
  invoiceNo: number;
}

export function createInvoiceService(db: SqlDatabase) {
  const invoiceRepo = new InvoiceRepository(db);
  const customerRepo = new CustomerRepository(db);
  const productRepo = new ProductRepository(db);
  const stock = createStockService(db);

  function complete(payload: CompleteInvoicePayload): CompleteInvoiceResult {
    const { invoice, payment, allowNegativeStock = false, requestId } = payload;
    if (requestId !== undefined && !/^[a-zA-Z0-9:_-]{8,128}$/.test(requestId)) {
      throw new Error('Invalid checkout request ID');
    }
    const payloadHash = requestId
      ? createHash('sha256').update(JSON.stringify({ invoice, payment, allowNegativeStock })).digest('hex')
      : null;

    const txn = db.transaction((): CompleteInvoiceResult => {
      if (requestId) {
        const previous = db.prepare('SELECT payload_hash, invoice_id, invoice_no FROM invoice_requests WHERE request_id = ?')
          .get(requestId) as { payload_hash: string; invoice_id: number; invoice_no: number } | undefined;
        if (previous) {
          if (previous.payload_hash !== payloadHash) throw new Error('Checkout request ID reused with different payload');
          return { invoiceId: previous.invoice_id, invoiceNo: previous.invoice_no };
        }
      }
      // 1. Validate & recalculate totals from shared module (never trust renderer totals blindly)
      const totals = calculateInvoiceTotals({
        items: invoice.items,
        overallDiscountMinor: invoice.discountMinor ?? 0,
        taxRatePercent: invoice.taxRatePercent ?? 0,
      });

      // Sanity check — grand total must match what the client sent (±1 paisa rounding tolerance)
      if (Math.abs(totals.grandTotalMinor - invoice.grandTotalMinor) > 1) {
        throw new Error(
          `Invoice total mismatch: calculated ${totals.grandTotalMinor} vs submitted ${invoice.grandTotalMinor}`
        );
      }

      // 2. Allocate sequential invoice number
      const invoiceNo = invoiceRepo.incrementCounter(invoice.series ?? 'INV');

      // 3. Determine paid / balance / received / change
      const cashReceivedMinor = payment?.cashTenderedMinor ?? invoice.cashReceivedMinor ?? totals.grandTotalMinor;
      const changeReturnedMinor = payment?.changeDueMinor ?? invoice.changeReturnedMinor ?? Math.max(0, cashReceivedMinor - totals.grandTotalMinor);
      const paidMinor = payment?.amountMinor ?? invoice.paidMinor ?? Math.min(totals.grandTotalMinor, cashReceivedMinor);
      const balanceMinor = Math.max(0, totals.grandTotalMinor - paidMinor);

      // 4. Insert invoice header
      const invoiceId = invoiceRepo.insertHeader({
        ...invoice,
        invoiceNo,
        subTotalMinor: totals.subTotalMinor,
        discountMinor: totals.discountMinor,
        taxRatePercent: totals.taxRatePercent,
        taxMinor: totals.taxMinor,
        grandTotalMinor: totals.grandTotalMinor,
        paidMinor,
        balanceMinor,
        status: 'completed',
        cashReceivedMinor,
        changeReturnedMinor,
        paymentMethod: payment?.method || invoice.paymentType || 'cash',
      });

      // 5. Insert items + deduct stock for each line
      for (const item of invoice.items) {
        invoiceRepo.insertItem(invoiceId, item);

        if (item.productId) {
          const product = productRepo.getById(item.productId);
          // SQLite returns track_stock as integer 1/0; coerce to bool
          const shouldTrack = product && (product.trackStock || (product as any).track_stock);
          if (shouldTrack) {
            stock.adjust({
              productId: item.productId,
              qtyChange: -item.qty,
              type: 'sale',
              costMinor: item.costMinor ?? 0,
              refType: 'invoice',
              refId: String(invoiceId),
              userId: invoice.userId,
              allowNegativeStock,
            });
          }
        }
      }

      // 6. Record payment
      if (payment) {
        invoiceRepo.insertPayment(invoiceId, payment);
      }

      // 7. Customer ledger entry
      const prevBalance = customerRepo.getLatestBalance(invoice.customerId);
      const newBalance = prevBalance + balanceMinor;

      customerRepo.insertLedgerEntry({
        partyType: 'customer',
        partyId: invoice.customerId,
        debitMinor: totals.grandTotalMinor,
        creditMinor: paidMinor,
        balanceAfterMinor: newBalance,
        refType: 'invoice',
        refId: String(invoiceId),
        description: `Invoice #${invoiceNo}`,
      });

      // Update customer running balance
      if (balanceMinor > 0 && invoice.customerId > 1) {
        customerRepo.addToBalance(invoice.customerId, balanceMinor);
      }

      // 8. Cash book entry for cash payments
      if (payment && ['cash', 'split'].includes(payment.method)) {
        const cashIn = payment.method === 'split'
          ? payment.splitDetails?.cashMinor ?? payment.amountMinor
          : payment.amountMinor;
        if (cashIn > 0) {
          db.prepare(`
            INSERT INTO cash_book (type, amount_minor, category, note, shift_id)
            VALUES ('in', ?, 'Sales', ?, ?)
          `).run(cashIn, `Invoice #${invoiceNo}`, invoice.registerSessionId ?? null);
        }
      }

      // 8b. Update open shift's cash drawer totals in register_sessions if table exists
      const hasRegSessions = (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='register_sessions'").get() as any);
      if (hasRegSessions) {
        const activeSession = invoice.registerSessionId
          ? (db.prepare("SELECT id FROM register_sessions WHERE id = ?").get(invoice.registerSessionId) as any)
          : (db.prepare("SELECT id FROM register_sessions WHERE LOWER(status) = 'open' ORDER BY id DESC LIMIT 1").get() as any);

        if (activeSession) {
          const isCash = !payment || payment.method === 'cash';
          const isCard = payment?.method === 'card';
          const isCredit = payment?.method === 'credit' || balanceMinor > 0;
          const cashAmount = isCash ? paidMinor : (payment?.splitDetails?.cashMinor ?? 0);
          const cardAmount = isCard ? paidMinor : (payment?.splitDetails?.cardMinor ?? 0);
          const creditAmount = isCredit ? balanceMinor : 0;

          db.prepare(`
            UPDATE register_sessions
            SET cash_sales_minor = cash_sales_minor + ?,
                card_sales_minor = card_sales_minor + ?,
                credit_sales_minor = credit_sales_minor + ?,
                total_invoices = total_invoices + 1
            WHERE id = ?
          `).run(cashAmount, cardAmount, creditAmount, activeSession.id);
        }
      }

      // 9. Audit log
      db.prepare(`
        INSERT INTO audit_log (user_id, action, entity, entity_id, details_after)
        VALUES (?, 'CREATE_INVOICE', 'invoices', ?, ?)
      `).run(
        invoice.userId ?? null,
        String(invoiceId),
        JSON.stringify({ invoiceNo, grandTotal: totals.grandTotalMinor, paidMinor, balanceMinor })
      );

      if (requestId) {
        db.prepare('INSERT INTO invoice_requests (request_id, payload_hash, invoice_id, invoice_no) VALUES (?, ?, ?, ?)')
          .run(requestId, payloadHash, invoiceId, invoiceNo);
      }
      return { invoiceId, invoiceNo };
    });

    return txn();
  }

  // -----------------------------------------------------------------------
  // processReturn — restock + credit note + ledger in one transaction
  // -----------------------------------------------------------------------
  function processReturn(opts: {
    invoiceId: number;
    customerId: number;
    reason: string;
    userId?: number;
    shiftId?: number;
    refundMethod?: string;
    items: Array<{
      productId: number;
      qty: number;
      rateMinor: number;
      refundMinor: number;
      restockItem?: boolean;
    }>;
  }): { returnId: number; returnNo: string } {
    const txn = db.transaction(() => {
      // Determine active shift if not explicitly provided
      let shiftId = opts.shiftId;
      if (!shiftId) {
        try {
          const hasRegTable = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='register_sessions'").get();
          if (hasRegTable) {
            const activeSession = db.prepare("SELECT id FROM register_sessions WHERE status = 'open' ORDER BY id DESC LIMIT 1").get() as any;
            shiftId = activeSession?.id;
          }
        } catch {}
      }

      const refundMethod = opts.refundMethod || 'cash';

      // Generate return number
      const count = (db.prepare('SELECT COUNT(*) as c FROM sales_returns').get() as any)?.c ?? 0;
      const returnNo = `RTN-${String(count + 1).padStart(5, '0')}`;
      const totalRefundMinor = opts.items.reduce((s, i) => s + i.refundMinor, 0);

      const returnCols = (db.prepare('PRAGMA table_info(sales_returns)').all() as any[]).map((c: any) => c.name);
      let info: any;
      if (returnCols.includes('shift_id') && returnCols.includes('refund_method')) {
        info = db.prepare(`
          INSERT INTO sales_returns (return_no, invoice_id, customer_id, total_refund_minor, reason, user_id, shift_id, refund_method)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(returnNo, opts.invoiceId, opts.customerId, totalRefundMinor, opts.reason, opts.userId ?? null, shiftId ?? null, refundMethod);
      } else {
        info = db.prepare(`
          INSERT INTO sales_returns (return_no, invoice_id, customer_id, total_refund_minor, reason, user_id)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(returnNo, opts.invoiceId, opts.customerId, totalRefundMinor, opts.reason, opts.userId ?? null);
      }
      const returnId = Number(info.lastInsertRowid);

      for (const item of opts.items) {
        db.prepare(`
          INSERT INTO sales_return_items (return_id, product_id, qty, rate_minor, refund_minor, restock_item)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(returnId, item.productId, item.qty, item.rateMinor, item.refundMinor, item.restockItem !== false ? 1 : 0);

        if (item.restockItem !== false) {
          const prod = productRepo.getById(item.productId) as any;
          const shouldTrack = prod && (prod.trackStock || prod.track_stock);
          if (shouldTrack) {
            stock.adjust({
              productId: item.productId,
              qtyChange: item.qty,
              type: 'return',
              costMinor: 0,
              refType: 'return',
              refId: String(returnId),
              userId: opts.userId,
              allowNegativeStock: false,
            });
          }
        }
      }

      // Ledger credit note
      const prevBalance = customerRepo.getLatestBalance(opts.customerId);
      customerRepo.insertLedgerEntry({
        partyType: 'customer',
        partyId: opts.customerId,
        debitMinor: 0,
        creditMinor: totalRefundMinor,
        balanceAfterMinor: Math.max(0, prevBalance - totalRefundMinor),
        refType: 'return',
        refId: String(returnId),
        description: `Return ${returnNo} for Invoice #${opts.invoiceId}`,
      });

      if (opts.customerId > 1) {
        customerRepo.subtractFromBalance(opts.customerId, totalRefundMinor);
      }

      // Cash out if refund paid in cash
      if (refundMethod !== 'credit' && totalRefundMinor > 0) {
        db.prepare(`
          INSERT INTO cash_book (type, amount_minor, category, note, shift_id)
          VALUES ('out', ?, 'Returns', ?, ?)
        `).run(totalRefundMinor, `Return ${returnNo}`, shiftId ?? null);
      }

      db.prepare(`
        INSERT INTO audit_log (user_id, action, entity, entity_id, details_after)
        VALUES (?, 'SALES_RETURN', 'sales_returns', ?, ?)
      `).run(opts.userId ?? null, String(returnId), JSON.stringify({ returnNo, totalRefundMinor, shiftId, refundMethod }));

      return { returnId, returnNo };
    });

    return txn();
  }

  return { complete, processReturn };
}

export type InvoiceService = ReturnType<typeof createInvoiceService>;
