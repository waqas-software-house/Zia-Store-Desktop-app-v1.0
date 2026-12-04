// src/shared/lib/customerLedger.ts — Udhar Customer Ledger, Aging 30/60/90 & FIFO Payment Allocation
import type { Customer, LedgerEntry, Invoice } from '../../../shared/types';
import { formatMoney, toMajor } from '../../../shared/money';

export interface AgingAnalysis {
  currentMinor: number;     // 0-30 days
  days31To60Minor: number;  // 31-60 days
  days61To90Minor: number;  // 61-90 days
  over90DaysMinor: number;  // > 90 days
  totalOverdueMinor: number;
}

export interface UnpaidInvoice {
  invoiceId: number;
  invoiceNo: number;
  date: string;
  totalMinor: number;
  paidMinor: number;
  balanceMinor: number;
}

/**
 * Computes 30/60/90-day aging buckets for a customer based on unpaid invoice dates.
 */
export function computeCustomerAging(
  unpaidInvoices: UnpaidInvoice[],
  referenceDate: Date = new Date()
): AgingAnalysis {
  let currentMinor = 0;
  let days31To60Minor = 0;
  let days61To90Minor = 0;
  let over90DaysMinor = 0;

  for (const inv of unpaidInvoices) {
    const bal = inv.balanceMinor;
    if (bal <= 0) continue;

    const invDate = new Date(inv.date);
    const diffMs = referenceDate.getTime() - invDate.getTime();
    const daysOld = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (daysOld <= 30) {
      currentMinor += bal;
    } else if (daysOld <= 60) {
      days31To60Minor += bal;
    } else if (daysOld <= 90) {
      days61To90Minor += bal;
    } else {
      over90DaysMinor += bal;
    }
  }

  const totalOverdueMinor = days31To60Minor + days61To90Minor + over90DaysMinor;

  return {
    currentMinor,
    days31To60Minor,
    days61To90Minor,
    over90DaysMinor,
    totalOverdueMinor,
  };
}

/**
 * Allocates a received payment against unpaid invoices using FIFO (First In First Out).
 * Oldest invoice is satisfied first.
 */
export function allocatePaymentFifo(
  paymentAmountMinor: number,
  unpaidInvoices: UnpaidInvoice[]
): {
  allocatedInvoices: Array<{ invoiceNo: number; allocatedMinor: number; remainingInvoiceBalanceMinor: number }>;
  unallocatedChangeMinor: number;
} {
  // Sort oldest first
  const sorted = [...unpaidInvoices].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  let remainingPayment = paymentAmountMinor;
  const allocations: Array<{ invoiceNo: number; allocatedMinor: number; remainingInvoiceBalanceMinor: number }> = [];

  for (const inv of sorted) {
    if (remainingPayment <= 0) break;
    const toSettle = Math.min(inv.balanceMinor, remainingPayment);
    if (toSettle > 0) {
      allocations.push({
        invoiceNo: inv.invoiceNo,
        allocatedMinor: toSettle,
        remainingInvoiceBalanceMinor: inv.balanceMinor - toSettle,
      });
      remainingPayment -= toSettle;
    }
  }

  return {
    allocatedInvoices: allocations,
    unallocatedChangeMinor: remainingPayment,
  };
}

/**
 * Generates an encrypted WhatsApp payment reminder URL.
 */
export function generateWhatsAppReminderUrl(
  customer: Customer,
  storeName = 'Zia Store Malakand'
): string {
  const phone = (customer.phone || '').replace(/\D/g, '');
  const targetPhone = phone.startsWith('0') ? `92${phone.slice(1)}` : phone;

  const text = encodeURIComponent(
    `السلام علیکم ${customer.name} صاحب،\n\nامید ہے آپ خیریت سے ہوں گے۔\n` +
    `${storeName} کے کھاتے کے مطابق آپ کا واجب الادا بقایا رقم: *${toMajor(customer.currentBalanceMinor || 0)} PKR* ہے۔\n\n` +
    `براہ کرم جلد از جلد رقم جمع کروا کر کھاتہ کلیئر فرمائیں۔ شکریہ!\n${storeName}`
  );

  return `https://wa.me/${targetPhone}?text=${text}`;
}
