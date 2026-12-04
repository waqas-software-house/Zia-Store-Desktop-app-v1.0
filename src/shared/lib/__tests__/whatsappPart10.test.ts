// src/shared/lib/__tests__/whatsappPart10.test.ts — Unit tests for WhatsApp Providers, Templates & Aging
import { describe, it, expect } from 'vitest';
import {
  WaMeDeepLinkProvider,
  generateInvoiceReceiptText,
  generatePaymentReminderText,
  generateAccountStatementText,
  generateFormalOverdueNoticeText,
} from '../../whatsapp/provider';
import {
  computeCustomerAging,
  allocatePaymentFifo,
  type UnpaidInvoice,
} from '../customerLedger';
import type { Customer, Invoice } from '../../../../shared/types';
import { toMinor } from '../../../../shared/money';

describe('PART 10 — WhatsApp Module & Customer Aging', () => {
  const dummyCustomer: Customer = {
    id: 10,
    name: 'Muhammad Tariq',
    phone: '0300-1234567',
    address: 'Batkhela Bazaar',
    taxStatus: 'Non-Filer',
    currentBalanceMinor: 2500000, // PKR 25,000.00
    creditLimitMinor: 5000000,
    isActive: true,
  };

  const dummyInvoice: Invoice = {
    id: 101,
    invoiceNo: 101,
    series: 'INV',
    date: '2026-10-01T10:00:00.000Z',
    customerId: 10,
    customerName: 'Muhammad Tariq',
    status: 'completed',
    items: [],
    totalQty: 5,
    subTotalMinor: toMinor(5000),
    discountMinor: 0,
    taxRatePercent: 0,
    taxMinor: 0,
    grandTotalMinor: toMinor(5000),
    paidMinor: toMinor(3000),
    balanceMinor: toMinor(2000),
    paymentType: 'split',
  };

  describe('wa.me Deep Link Protocol', () => {
    it('formats Pakistani phone numbers correctly', () => {
      expect(WaMeDeepLinkProvider.formatPhone('03001234567')).toBe('923001234567');
      expect(WaMeDeepLinkProvider.formatPhone('+92 300 1234567')).toBe('923001234567');
      expect(WaMeDeepLinkProvider.formatPhone('0345-9876543')).toBe('923459876543');
    });

    it('builds valid universal wa.me deep links', () => {
      const url = WaMeDeepLinkProvider.buildUrl('03001234567', 'Hello from Zia Store');
      expect(url).toBe('https://wa.me/923001234567?text=Hello%20from%20Zia%20Store');
    });
  });

  describe('Bilingual Templates', () => {
    it('generates English and Urdu invoice receipts', () => {
      const enReceipt = generateInvoiceReceiptText(dummyInvoice, dummyCustomer, 'Zia Store', '+92 300 0000000', 'en');
      expect(enReceipt).toContain('ZIA STORE');
      expect(enReceipt).toContain('#101');
      expect(enReceipt).toContain('5,000');
      expect(enReceipt).toContain('Balance Due: PKR 2,000');

      const urReceipt = generateInvoiceReceiptText(dummyInvoice, dummyCustomer, 'Zia Store', '+92 300 0000000', 'ur');
      expect(urReceipt).toContain('ڈیجیٹل رسید');
      expect(urReceipt).toContain('#101');
      expect(urReceipt).toContain('روپے');
    });

    it('generates courteous balance reminders in Urdu and English', () => {
      const enReminder = generatePaymentReminderText(dummyCustomer, 'Zia Store', '+92 300 0000000', 'en');
      expect(enReminder).toContain('Muhammad Tariq');
      expect(enReminder).toContain('PKR 25,000');

      const urReminder = generatePaymentReminderText(dummyCustomer, 'Zia Store', '+92 300 0000000', 'ur');
      expect(urReminder).toContain('السلام علیکم');
      expect(urReminder).toContain('25,000');
    });

    it('generates formal overdue debt notices', () => {
      const notice = generateFormalOverdueNoticeText(dummyCustomer, 45, 'Zia Store', '+92 300 0000000', 'en');
      expect(notice).toContain('FORMAL NOTICE');
      expect(notice).toContain('45 days');
      expect(notice).toContain('PKR 25,000');
    });
  });

  describe('Udhar Aging Analysis & FIFO Allocation', () => {
    it('accurately buckets overdue invoices across 30, 60, 90+ day aging brackets', () => {
      const refDate = new Date('2026-10-07T00:00:00Z');
      const unpaidInvoices: UnpaidInvoice[] = [
        {
          invoiceId: 1,
          invoiceNo: 1001,
          date: '2026-10-01T00:00:00Z', // 6 days ago -> current (0-30 days)
          totalMinor: 10000,
          paidMinor: 0,
          balanceMinor: 10000,
        },
        {
          invoiceId: 2,
          invoiceNo: 1002,
          date: '2026-08-15T00:00:00Z', // 53 days ago -> 31-60 days
          totalMinor: 20000,
          paidMinor: 5000,
          balanceMinor: 15000,
        },
        {
          invoiceId: 3,
          invoiceNo: 1003,
          date: '2026-07-15T00:00:00Z', // 84 days ago -> 61-90 days
          totalMinor: 30000,
          paidMinor: 0,
          balanceMinor: 30000,
        },
        {
          invoiceId: 4,
          invoiceNo: 1004,
          date: '2026-05-01T00:00:00Z', // >90 days
          totalMinor: 40000,
          paidMinor: 0,
          balanceMinor: 40000,
        },
      ];

      const aging = computeCustomerAging(unpaidInvoices, refDate);
      expect(aging.currentMinor).toBe(10000);
      expect(aging.days31To60Minor).toBe(15000);
      expect(aging.days61To90Minor).toBe(30000);
      expect(aging.over90DaysMinor).toBe(40000);
      expect(aging.totalOverdueMinor).toBe(85000);
    });

    it('allocates received payments against invoices using strict FIFO', () => {
      const unpaidInvoices: UnpaidInvoice[] = [
        { invoiceId: 1, invoiceNo: 101, date: '2026-09-01', totalMinor: 5000, paidMinor: 0, balanceMinor: 5000 },
        { invoiceId: 2, invoiceNo: 102, date: '2026-09-10', totalMinor: 8000, paidMinor: 0, balanceMinor: 8000 },
        { invoiceId: 3, invoiceNo: 103, date: '2026-09-20', totalMinor: 6000, paidMinor: 0, balanceMinor: 6000 },
      ];

      // Customer pays 10,000 (settles 5,000 of #101, and 5,000 of #102, leaving 3,000 balance on #102)
      const res = allocatePaymentFifo(10000, unpaidInvoices);
      expect(res.allocatedInvoices).toHaveLength(2);
      expect(res.allocatedInvoices[0].invoiceNo).toBe(101);
      expect(res.allocatedInvoices[0].allocatedMinor).toBe(5000);
      expect(res.allocatedInvoices[0].remainingInvoiceBalanceMinor).toBe(0);

      expect(res.allocatedInvoices[1].invoiceNo).toBe(102);
      expect(res.allocatedInvoices[1].allocatedMinor).toBe(5000);
      expect(res.allocatedInvoices[1].remainingInvoiceBalanceMinor).toBe(3000);

      expect(res.unallocatedChangeMinor).toBe(0);
    });
  });
});
