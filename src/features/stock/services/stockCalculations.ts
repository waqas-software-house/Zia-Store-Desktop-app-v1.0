// src/features/stock/services/stockCalculations.ts — Valuation, Expiry Windows, Stock-Take & Dead Stock
import type { Product, StockBatch } from '../../../shared/types';
import { toMinor } from '../../../../shared/money';

export interface BatchItem {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  batchNo: string;
  expiryDate: string;
  qty: number;
  costMinor: number;
}

export type ExpiryWindow = 'expired' | '30_days' | '60_days' | '90_days' | 'safe';

/**
 * Classifies an expiry date into the corresponding warning window.
 */
export function classifyExpiry(expiryDateStr?: string, referenceDate: Date = new Date()): {
  window: ExpiryWindow;
  daysRemaining: number;
  isExpired: boolean;
  isNearExpiry: boolean;
} {
  if (!expiryDateStr) {
    return { window: 'safe', daysRemaining: 9999, isExpired: false, isNearExpiry: false };
  }

  const exp = new Date(expiryDateStr);
  const diffMs = exp.getTime() - referenceDate.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysRemaining <= 0) {
    return { window: 'expired', daysRemaining, isExpired: true, isNearExpiry: true };
  }
  if (daysRemaining <= 30) {
    return { window: '30_days', daysRemaining, isExpired: false, isNearExpiry: true };
  }
  if (daysRemaining <= 60) {
    return { window: '60_days', daysRemaining, isExpired: false, isNearExpiry: true };
  }
  if (daysRemaining <= 90) {
    return { window: '90_days', daysRemaining, isExpired: false, isNearExpiry: false };
  }
  return { window: 'safe', daysRemaining, isExpired: false, isNearExpiry: false };
}

/**
 * Computes Inventory Valuation using FIFO and Weighted Average methods.
 */
export function computeValuation(
  products: Product[],
  batches: BatchItem[] = []
): {
  totalUnits: number;
  weightedValuationMinor: number;
  fifoValuationMinor: number;
  retailValuationMinor: number;
} {
  let totalUnits = 0;
  let weightedValuationMinor = 0;
  let retailValuationMinor = 0;

  for (const p of products) {
    const stock = p.currentStock || 0;
    totalUnits += stock;
    weightedValuationMinor += (p.costMinor || 0) * stock;
    retailValuationMinor += (p.salePriceMinor || 0) * stock;
  }

  // FIFO valuation: matches oldest purchased batches first
  let fifoValuationMinor = 0;
  if (batches.length > 0) {
    for (const p of products) {
      const prodBatches = batches
        .filter((b) => b.productId === p.id && b.qty > 0)
        .sort((a, b) => new Date(a.expiryDate || 0).getTime() - new Date(b.expiryDate || 0).getTime());

      let remainingStock = p.currentStock || 0;
      for (const b of prodBatches) {
        if (remainingStock <= 0) break;
        const take = Math.min(remainingStock, b.qty);
        fifoValuationMinor += take * b.costMinor;
        remainingStock -= take;
      }
      if (remainingStock > 0) {
        // Fallback for remaining units to product cost
        fifoValuationMinor += remainingStock * (p.costMinor || 0);
      }
    }
  } else {
    fifoValuationMinor = weightedValuationMinor;
  }

  return {
    totalUnits,
    weightedValuationMinor,
    fifoValuationMinor,
    retailValuationMinor,
  };
}

/**
 * Calculates stock-take variance.
 */
export interface StockTakeItem {
  productId: number;
  name: string;
  sku: string;
  systemStock: number;
  countedQty: number;
  costMinor: number;
  varianceQty: number; // countedQty - systemStock
  varianceCostMinor: number; // varianceQty * costMinor
}

export function computeStockTakeItem(
  product: Product,
  countedQty: number
): StockTakeItem {
  const systemStock = product.currentStock || 0;
  const varianceQty = countedQty - systemStock;
  const costMinor = product.costMinor || 0;
  const varianceCostMinor = varianceQty * costMinor;

  return {
    productId: product.id,
    name: product.name,
    sku: product.sku,
    systemStock,
    countedQty,
    costMinor,
    varianceQty,
    varianceCostMinor,
  };
}

/**
 * Dead Stock analysis: returns products that have not sold in `daysThreshold` days.
 */
export function identifyDeadStock(
  products: Product[],
  lastSaleDates: Record<number, string>, // productId -> ISO date
  daysThreshold = 60,
  referenceDate: Date = new Date()
): Array<{ product: Product; daysSinceLastSale: number; lockedCapitalMinor: number }> {
  const result: Array<{ product: Product; daysSinceLastSale: number; lockedCapitalMinor: number }> = [];

  for (const p of products) {
    if ((p.currentStock || 0) <= 0) continue;

    const lastSale = lastSaleDates[p.id];
    let daysSince = 999;
    if (lastSale) {
      const diffMs = referenceDate.getTime() - new Date(lastSale).getTime();
      daysSince = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    }

    if (daysSince >= daysThreshold) {
      result.push({
        product: p,
        daysSinceLastSale: daysSince,
        lockedCapitalMinor: (p.costMinor || 0) * (p.currentStock || 0),
      });
    }
  }

  return result.sort((a, b) => b.lockedCapitalMinor - a.lockedCapitalMinor);
}

/**
 * Checksum calculation for EAN-13 barcodes.
 */
export function calculateEan13Checksum(first12Digits: string): number {
  if (first12Digits.length !== 12 || !/^\d{12}$/.test(first12Digits)) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(first12Digits[i], 10);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const mod = sum % 10;
  return mod === 0 ? 0 : 10 - mod;
}

/**
 * Generates an internal valid EAN-13 barcode.
 */
export function generateInternalEan13(productId: number): string {
  // Prefix 20 (internal store) + 10 digits padded product id
  const base = `20${String(productId).padStart(10, '0')}`;
  const chk = calculateEan13Checksum(base);
  return `${base}${chk}`;
}
