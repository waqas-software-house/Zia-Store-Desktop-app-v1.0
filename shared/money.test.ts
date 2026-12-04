// shared/money.test.ts - Unit tests for money & invoice calculations
import { describe, it, expect } from 'vitest';
import {
  toMinor,
  toMajor,
  formatMoney,
  calculateLineTotal,
  calculateInvoiceTotals,
} from './money';

describe('Money Conversion & Calculations', () => {
  it('correctly converts major units to integer minor units (paisa)', () => {
    expect(toMinor(100)).toBe(10000);
    expect(toMinor('3099.00')).toBe(309900);
    expect(toMinor('25.50')).toBe(2550);
    expect(toMinor(0)).toBe(0);
  });

  it('correctly converts minor units back to major units', () => {
    expect(toMajor(10000)).toBe(100);
    expect(toMajor(309900)).toBe(3099);
    expect(toMajor(2550)).toBe(25.5);
  });

  it('formats money as string', () => {
    expect(formatMoney(309900)).toBe('3,099.00');
    expect(formatMoney(120050)).toBe('1,200.50');
  });

  it('calculates single line total correctly', () => {
    // 2 x 3099.00 = 6198.00
    const line1 = calculateLineTotal({
      qty: 2,
      rateMinor: toMinor(3099),
    });
    expect(line1.lineSubTotalMinor).toBe(toMinor(6198));
    expect(line1.lineTotalMinor).toBe(toMinor(6198));

    // 1 x 3999.00 with 100.00 discount = 3899.00 (from screenshot row 5)
    const line5 = calculateLineTotal({
      qty: 1,
      rateMinor: toMinor(3999),
      lineDiscountMinor: toMinor(100),
    });
    expect(line5.lineSubTotalMinor).toBe(toMinor(3999));
    expect(line5.lineDiscountMinor).toBe(toMinor(100));
    expect(line5.lineTotalMinor).toBe(toMinor(3899));
  });

  it('reproduces exact screenshot totals for the 8 items', () => {
    const items = [
      { qty: 2, rateMinor: toMinor(3099) }, // Live Broiler Chicken (lot): 6198
      { qty: 1, rateMinor: toMinor(2399) }, // Dressed Fresh Meat: 2399
      { qty: 2, rateMinor: toMinor(1799) }, // Broiler Karahi Cut: 3598
      { qty: 2, rateMinor: toMinor(2599) }, // Desi Chicken Dressed: 5198
      { qty: 1, rateMinor: toMinor(3999), lineDiscountMinor: toMinor(100) }, // Full Chicken: 3899
      { qty: 1, rateMinor: toMinor(2899) }, // Boneless Breast: 2899
      { qty: 1, rateMinor: toMinor(3899) }, // Boneless Thigh: 3899
      { qty: 1, rateMinor: toMinor(2799) }, // Farm Eggs: 2799
    ];

    const totals = calculateInvoiceTotals({ items, taxRatePercent: 0 });

    expect(totals.totalQty).toBe(11.00);
    // SubTotal = 6198 + 2399 + 3598 + 5198 + 3999 + 2899 + 3899 + 2799 = 30989
    expect(toMajor(totals.subTotalMinor)).toBe(30989);
    // Grand Total after 100 discount = 30889 (or 30989 if no discount)
    expect(toMajor(totals.discountMinor)).toBe(100);
    expect(toMajor(totals.grandTotalMinor)).toBe(30889);
  });

  it('calculates tax and VAT correctly for Filer and Non-Filer', () => {
    const items = [
      { qty: 1, rateMinor: toMinor(1000) },
    ];

    // 0% VAT
    const noTax = calculateInvoiceTotals({ items, taxRatePercent: 0 });
    expect(noTax.taxMinor).toBe(0);
    expect(noTax.grandTotalMinor).toBe(toMinor(1000));

    // 18% standard VAT
    const withVat = calculateInvoiceTotals({ items, taxRatePercent: 18 });
    expect(withVat.taxMinor).toBe(toMinor(180));
    expect(withVat.grandTotalMinor).toBe(toMinor(1180));
  });

  it('handles partial payment and calculates remaining balance for credit sale', () => {
    const items = [
      { qty: 2, rateMinor: toMinor(2500) }, // 5000 Total
    ];
    const totals = calculateInvoiceTotals({ items, taxRatePercent: 0 });
    expect(totals.grandTotalMinor).toBe(toMinor(5000));

    // Partial cash payment of 3000 -> 2000 remaining on customer ledger
    const paidMinor = toMinor(3000);
    const balanceMinor = totals.grandTotalMinor - paidMinor;
    expect(toMajor(balanceMinor)).toBe(2000);

    // Full credit sale (F12) -> 0 paid, 5000 balance
    const creditPaidMinor = 0;
    const creditBalanceMinor = totals.grandTotalMinor - creditPaidMinor;
    expect(toMajor(creditBalanceMinor)).toBe(5000);
  });
});

