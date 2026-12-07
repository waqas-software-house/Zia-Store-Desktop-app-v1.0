import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SalesScreen } from '../features/sales/SalesScreen';
import { generateInvoicePrintHtml } from '../features/sales/invoicePrintTemplate';
import type { Invoice } from '../../shared/types';
import { generateThermalReceiptHtml } from '../../electron/printing/thermalReceiptTemplate';

const locale = vi.hoisted(() => ({ language: 'ur' as 'en' | 'ur' }));
vi.mock('../shared/hooks/useI18n', () => ({
  useI18n: () => ({ language: locale.language, isRtl: locale.language === 'ur' }),
}));

const receipt = {
  invoiceNo: 'INV-123', date: '2026-12-07', time: '15:04', paymentMethod: 'credit',
  customerName: 'علی & Sons', items: [{ name: 'Tea', urduName: 'چائے', qty: 2, rate: 25, total: 50 }],
  subtotal: 50, discount: 5, discountPercent: 10, grandTotal: 45, paidAmount: 0, dueAmount: 45,
};

describe('invoice localization', () => {
  it('uses the app language for the invoice registry controls', () => {
    locale.language = 'ur';
    const html = renderToStaticMarkup(React.createElement(SalesScreen));
    expect(html.split('>')[0]).toMatch(/lang="ur".*dir="rtl"/);
    expect(html.includes('تمام بل')).toBe(true);
    expect(html.includes('Loading sales history...')).toBe(false);
    expect(html.includes('PKR')).toBe(true);
  });

  it('renders an Urdu thermal invoice without reordering amounts, numbers, or names', () => {
    const html = generateThermalReceiptHtml({ ...receipt, language: 'ur' });
    expect(html.split('\n')[1]).toBe('<html lang="ur" dir="rtl">');
    expect(html).toContain('بل نمبر');
    expect(html).toContain('بقایا رقم');
    expect(html).toContain('ادا شدہ (ادھار)');
    expect(html).toContain('<bdi dir="ltr">INV-123</bdi>');
    expect(html).toContain('<bdi dir="ltr">Rs. 45.00</bdi>');
    expect(html).toContain('<bdi dir="ltr">+92 300 1234567</bdi>');
    expect(html).toContain('<bdi dir="auto">علی &amp; Sons</bdi>');
    expect(html).toContain('ZIA STORE MALAKAND');
    expect(html).not.toContain('Remaining Due');
  });

  it('prints an isolated Urdu A4 invoice without changing amounts or branding', () => {
    const invoice: Invoice = {
      invoiceNo: 123, series: 'INV', customerId: 1, date: receipt.date, customerName: receipt.customerName,
      paymentType: 'credit', status: 'completed', items: [],
      subTotalMinor: 5000, grandTotalMinor: 4500, discountMinor: 500, paidMinor: 0,
      totalQty: 0, taxRatePercent: 0, taxMinor: 0, balanceMinor: 4500,
    };
    const html = generateInvoicePrintHtml(invoice, 'ur', '/font.ttf');
    expect(html.split('\n')[1]).toBe('<html lang="ur" dir="rtl">');
    expect(html).toContain('<label>گاہک</label>');
    expect(html).toContain('<bdi dir="ltr">#123</bdi>');
    expect(html).toContain('<bdi dir="ltr">Rs. 0.00</bdi>');
    expect(html).toContain('علی &amp; Sons');
    expect(html).toContain('ZIA STORE MALAKAND');
  });

  it('retains English receipt labels when no locale is supplied', () => {
    const html = generateThermalReceiptHtml(receipt);
    expect(html.split('\n')[1]).toMatch(/lang="en"/);
    expect(html).toContain('Inv #:');
    expect(html).toContain('Remaining Due');
  });
});
