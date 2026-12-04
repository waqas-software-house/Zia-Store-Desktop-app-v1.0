// src/shared/lib/__tests__/stockPart5.test.ts — Unit tests for Valuation, FEFO, Stock-Take & Expiry
import { describe, it, expect } from 'vitest';
import {
  classifyExpiry,
  computeValuation,
  computeStockTakeItem,
  identifyDeadStock,
  calculateEan13Checksum,
  generateInternalEan13,
  type BatchItem,
} from '../../../../src/features/stock/services/stockCalculations';
import { toMinor } from '../../../../shared/money';
import type { Product } from '../../../../shared/types';

describe('Part 5: Expiry Warning Windows', () => {
  const refDate = new Date('2026-10-01T12:00:00Z');

  it('classifies already expired products (< 0 days)', () => {
    const res = classifyExpiry('2026-09-25T00:00:00Z', refDate);
    expect(res.isExpired).toBe(true);
    expect(res.window).toBe('expired');
    expect(res.daysRemaining).toBeLessThanOrEqual(0);
  });

  it('classifies near-expiry batches within 30 days', () => {
    const res = classifyExpiry('2026-10-20T00:00:00Z', refDate);
    expect(res.isExpired).toBe(false);
    expect(res.isNearExpiry).toBe(true);
    expect(res.window).toBe('30_days');
    expect(res.daysRemaining).toBe(19);
  });

  it('classifies warning batches within 60 days', () => {
    const res = classifyExpiry('2026-11-15T00:00:00Z', refDate);
    expect(res.isExpired).toBe(false);
    expect(res.isNearExpiry).toBe(true);
    expect(res.window).toBe('60_days');
    expect(res.daysRemaining).toBe(45);
  });

  it('classifies alert batches within 90 days', () => {
    const res = classifyExpiry('2026-12-20T00:00:00Z', refDate);
    expect(res.isExpired).toBe(false);
    expect(res.isNearExpiry).toBe(false);
    expect(res.window).toBe('90_days');
    expect(res.daysRemaining).toBe(80);
  });

  it('classifies distant expiry (> 90 days) as safe', () => {
    const res = classifyExpiry('2027-06-01T00:00:00Z', refDate);
    expect(res.isExpired).toBe(false);
    expect(res.isNearExpiry).toBe(false);
    expect(res.window).toBe('safe');
  });
});

describe('Part 5: Valuation Engine (Weighted vs FIFO)', () => {
  const products: Product[] = [
    {
      id: 1,
      name: 'WESTERN 9',
      sku: 'SKU-001',
      barcode: '0401',
      categoryId: 1,
      costMinor: toMinor(2000), // 2000 PKR
      salePriceMinor: toMinor(3000), // 3000 PKR
      currentStock: 10,
      reorderLevel: 3,
      trackStock: true,
      taxRatePercent: 0,
      isActive: true,
    },
  ];

  it('computes weighted average cost valuation', () => {
    const res = computeValuation(products, []);
    expect(res.totalUnits).toBe(10);
    expect(res.weightedValuationMinor).toBe(toMinor(20000)); // 10 * 2000
    expect(res.retailValuationMinor).toBe(toMinor(30000)); // 10 * 3000
  });

  it('computes FIFO valuation across batches with varying purchase costs', () => {
    const batches: BatchItem[] = [
      {
        id: 101,
        productId: 1,
        productName: 'WESTERN 9',
        sku: 'SKU-001',
        batchNo: 'B-OLD',
        expiryDate: '2026-10-10',
        qty: 4,
        costMinor: toMinor(1800), // Old batch was cheaper
      },
      {
        id: 102,
        productId: 1,
        productName: 'WESTERN 9',
        sku: 'SKU-001',
        batchNo: 'B-NEW',
        expiryDate: '2026-12-10',
        qty: 6,
        costMinor: toMinor(2200), // New batch more expensive
      },
    ];

    const res = computeValuation(products, batches);
    // 4 units @ 1800 = 7,200 PKR + 6 units @ 2200 = 13,200 PKR => Total FIFO = 20,400 PKR
    expect(res.fifoValuationMinor).toBe(toMinor(20400));
  });
});

describe('Part 5: Stock-Take Variance & Posting Calculations', () => {
  const sampleProd: Product = {
    id: 5,
    name: 'Cooking Oil',
    sku: 'SKU-OIL',
    barcode: '0999',
    categoryId: 2,
    costMinor: toMinor(500),
    salePriceMinor: toMinor(600),
    currentStock: 20,
    reorderLevel: 5,
    trackStock: true,
    taxRatePercent: 0,
    isActive: true,
  };

  it('computes negative variance (shrinkage / loss)', () => {
    // Physical count found 18 units instead of 20
    const item = computeStockTakeItem(sampleProd, 18);
    expect(item.systemStock).toBe(20);
    expect(item.countedQty).toBe(18);
    expect(item.varianceQty).toBe(-2);
    expect(item.varianceCostMinor).toBe(toMinor(-1000)); // -2 * 500 = -1000 PKR
  });

  it('computes positive variance (surplus / found stock)', () => {
    // Physical count found 25 units instead of 20
    const item = computeStockTakeItem(sampleProd, 25);
    expect(item.varianceQty).toBe(5);
    expect(item.varianceCostMinor).toBe(toMinor(2500)); // +5 * 500 = +2500 PKR
  });
});

describe('Part 5: Dead Stock Identification', () => {
  const refDate = new Date('2026-10-01T00:00:00Z');
  const prods: Product[] = [
    {
      id: 1,
      name: 'Active Product',
      sku: 'ACT-1',
      barcode: '111',
      categoryId: 1,
      costMinor: toMinor(100),
      salePriceMinor: toMinor(150),
      currentStock: 10,
      reorderLevel: 5,
      trackStock: true,
      taxRatePercent: 0,
      isActive: true,
    },
    {
      id: 2,
      name: 'Slow Mover',
      sku: 'SLOW-2',
      barcode: '222',
      categoryId: 1,
      costMinor: toMinor(200),
      salePriceMinor: toMinor(300),
      currentStock: 50,
      reorderLevel: 5,
      trackStock: true,
      taxRatePercent: 0,
      isActive: true,
    },
  ];

  it('identifies products with zero sales in over 60 days', () => {
    const lastSaleDates: Record<number, string> = {
      1: '2026-09-25T00:00:00Z', // 6 days ago (Active)
      2: '2026-06-01T00:00:00Z', // ~122 days ago (Dead stock)
    };

    const dead = identifyDeadStock(prods, lastSaleDates, 60, refDate);
    expect(dead).toHaveLength(1);
    expect(dead[0].product.name).toBe('Slow Mover');
    expect(dead[0].daysSinceLastSale).toBeGreaterThan(60);
    expect(dead[0].lockedCapitalMinor).toBe(toMinor(10000)); // 50 * 200 = 10,000 PKR
  });
});

describe('Part 5: EAN-13 Checksum & Internal Barcode Generator', () => {
  it('calculates valid EAN-13 checksum according to standard modulo-10 algorithm', () => {
    // Example standard EAN-13: 400638133393 [1]
    const chk = calculateEan13Checksum('400638133393');
    expect(chk).toBe(1);
  });

  it('generates a full 13-digit internal barcode with prefix 20', () => {
    const code = generateInternalEan13(401);
    expect(code).toHaveLength(13);
    expect(code.startsWith('20')).toBe(true);

    // Verify generated checksum
    const first12 = code.substring(0, 12);
    const expectedChk = calculateEan13Checksum(first12);
    expect(parseInt(code[12], 10)).toBe(expectedChk);
  });
});
