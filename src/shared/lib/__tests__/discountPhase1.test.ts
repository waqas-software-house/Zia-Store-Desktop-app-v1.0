import { describe, it, expect, beforeEach } from 'vitest';
import { calculateLineTotal, calculateInvoiceTotals, toMinor } from '../../../../shared/money';
import { usePosStore } from '../../../features/pos/posStore';
import type { Product } from '../../../../shared/types';

const makeProduct = (id: number, name: string, pricePkr: number): Product => ({
  id,
  sku: `SKU-${id}`,
  barcode: `100${id}`,
  name,
  categoryId: 1,
  costMinor: toMinor(pricePkr * 0.7),
  salePriceMinor: toMinor(pricePkr),
  taxRatePercent: 0,
  trackStock: true,
  currentStock: 50,
  reorderLevel: 5,
  isActive: true,
});

describe('Phase 1 — Item & Invoice Discount Engine', () => {
  beforeEach(() => {
    usePosStore.getState().newInvoice(101);
  });

  it('preserves baseline invoice total: 90 + 250 + 200 = PKR 540', () => {
    const res = calculateInvoiceTotals({
      items: [
        { qty: 1, rateMinor: toMinor(90), lineDiscountMinor: 0 },
        { qty: 1, rateMinor: toMinor(250), lineDiscountMinor: 0 },
        { qty: 1, rateMinor: toMinor(200), lineDiscountMinor: 0 },
      ],
      overallDiscountMinor: 0,
      taxRatePercent: 0,
    });
    expect(res.subTotalMinor).toBe(toMinor(540));
    expect(res.grandTotalMinor).toBe(toMinor(540));
  });

  it('clamps excessive item discount so it never exceeds item subtotal or creates negative totals', () => {
    const line = calculateLineTotal({
      qty: 1,
      rateMinor: toMinor(200),
      lineDiscountMinor: toMinor(500), // excessive
      taxRatePercent: 0,
    });
    expect(line.lineDiscountMinor).toBe(toMinor(200));
    expect(line.lineTotalMinor).toBe(0);
  });

  it('prevents excessive invoice discount from causing negative grand total', () => {
    const res = calculateInvoiceTotals({
      items: [{ qty: 1, rateMinor: toMinor(500), lineDiscountMinor: toMinor(100) }],
      overallDiscountMinor: toMinor(900), // exceeds remaining 400
      taxRatePercent: 0,
    });
    expect(res.discountMinor).toBe(toMinor(500));
    expect(res.grandTotalMinor).toBe(0);
  });

  it('calculates VAT accurately on post-discount taxable base (no tax on discounted portion)', () => {
    const res = calculateInvoiceTotals({
      items: [{ qty: 2, rateMinor: toMinor(500), lineDiscountMinor: toMinor(100) }], // 1000 - 100 = 900
      overallDiscountMinor: toMinor(100), // 900 - 100 = 800 taxable
      taxRatePercent: 10, // 10% of 800 = 80
    });
    expect(res.subTotalMinor).toBe(toMinor(1000));
    expect(res.discountMinor).toBe(toMinor(200));
    expect(res.taxMinor).toBe(toMinor(80));
    expect(res.grandTotalMinor).toBe(toMinor(880));
  });

  it('dynamically recalculates percentage invoice discount when items are added/changed (no stale % or duplicate deduction)', () => {
    const store = usePosStore.getState();
    const p1 = makeProduct(1, 'Pepsi 500ml', 100);
    const p2 = makeProduct(2, 'Coca Cola 1.5L', 200);

    store.addItem(p1, 1); // 100
    store.addItem(p2, 2); // 400 -> subtotal 500
    store.setItemLineDiscount(p2.id, toMinor(50)); // remaining after line disc = 450
    store.setDiscountPercent(10); // 10% of 450 = 45 -> total disc = 95, grand total = 405

    let tab = usePosStore.getState().tabs.find((t) => t.id === usePosStore.getState().activeTabId)!;
    expect(tab.subTotalMinor).toBe(toMinor(500));
    expect(tab.overallDiscountMinor).toBe(toMinor(45));
    expect(tab.discountMinor).toBe(toMinor(95));
    expect(tab.grandTotalMinor).toBe(toMinor(405));

    // Add 1 more Pepsi (+100 -> subtotal 600, after line disc = 550, 10% = 55, total disc = 105, grand = 495)
    usePosStore.getState().addItem(p1, 1);
    tab = usePosStore.getState().tabs.find((t) => t.id === usePosStore.getState().activeTabId)!;
    expect(tab.subTotalMinor).toBe(toMinor(600));
    expect(tab.overallDiscountMinor).toBe(toMinor(55));
    expect(tab.discountMinor).toBe(toMinor(105));
    expect(tab.grandTotalMinor).toBe(toMinor(495));

    // Clear all discounts restores full subtotal
    usePosStore.getState().clearAllDiscounts();
    tab = usePosStore.getState().tabs.find((t) => t.id === usePosStore.getState().activeTabId)!;
    expect(tab.discountMinor).toBe(0);
    expect(tab.overallDiscountMinor).toBe(0);
    expect(tab.overallDiscountPercent).toBe(0);
    expect(tab.grandTotalMinor).toBe(toMinor(600));
  });
});
