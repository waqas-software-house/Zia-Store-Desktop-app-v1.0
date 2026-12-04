// electron/services/pricingService.ts — General Retail & Wholesale Product Rate History Service
import type { SqlDatabase } from '../db/database';

export interface ProductRateChangeInput {
  productId: number;
  sku?: string;
  productName: string;
  oldCostMinor?: number;
  newCostMinor?: number;
  oldRetailMinor?: number;
  newRetailMinor?: number;
  oldWholesaleMinor?: number;
  newWholesaleMinor?: number;
  reason?: string;
  changedBy?: string;
}

export interface ProductRateHistoryRecord {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  oldCostMinor: number;
  newCostMinor: number;
  oldRetailMinor: number;
  newRetailMinor: number;
  oldWholesaleMinor: number;
  newWholesaleMinor: number;
  reason?: string;
  changedBy?: string;
  createdAt: string;
}

export function createPricingService(db: SqlDatabase) {
  function mapRow(r: any): ProductRateHistoryRecord {
    return {
      id: r.id,
      productId: r.product_id,
      sku: r.sku || '',
      productName: r.product_name || '',
      oldCostMinor: r.old_cost_minor ?? 0,
      newCostMinor: r.new_cost_minor ?? 0,
      oldRetailMinor: r.old_retail_minor ?? 0,
      newRetailMinor: r.new_retail_minor ?? 0,
      oldWholesaleMinor: r.old_wholesale_minor ?? 0,
      newWholesaleMinor: r.new_wholesale_minor ?? 0,
      reason: r.reason || '',
      changedBy: r.changed_by || 'System',
      createdAt: r.created_at,
    };
  }

  return {
    getLatestDailyRate(): ProductRateHistoryRecord | null {
      const row = db
        .prepare('SELECT * FROM price_rate_history ORDER BY created_at DESC, id DESC LIMIT 1')
        .get() as any;
      return row ? mapRow(row) : null;
    },

    saveDailyRate(entry: ProductRateChangeInput): ProductRateHistoryRecord {
      const info = db
        .prepare(`
          INSERT INTO price_rate_history (
            product_id, sku, product_name,
            old_cost_minor, new_cost_minor,
            old_retail_minor, new_retail_minor,
            old_wholesale_minor, new_wholesale_minor,
            reason, changed_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          entry.productId ?? 0,
          entry.sku || '',
          entry.productName || 'Product',
          entry.oldCostMinor ?? 0,
          entry.newCostMinor ?? 0,
          entry.oldRetailMinor ?? 0,
          entry.newRetailMinor ?? 0,
          entry.oldWholesaleMinor ?? 0,
          entry.newWholesaleMinor ?? 0,
          entry.reason || 'Rate update',
          entry.changedBy || 'Admin'
        );

      const saved = db
        .prepare('SELECT * FROM price_rate_history WHERE id = ?')
        .get(info.lastInsertRowid) as any;
      return mapRow(saved);
    },

    getDailyRateHistory(limit: number = 100): ProductRateHistoryRecord[] {
      const rows = db
        .prepare('SELECT * FROM price_rate_history ORDER BY created_at DESC, id DESC LIMIT ?')
        .all(limit) as any[];
      return rows.map(mapRow);
    },
  };
}
