// electron/services/stockService.ts
// Stock service: adjustStock() runs in a single BEGIN IMMEDIATE transaction
// with stock_movements + products + audit_log writes.
import type { SqlDatabase } from '../db/database';
import { ProductRepository } from '../db/repositories/productRepository';

export interface StockAdjustOptions {
  productId: number;
  qtyChange: number;         // positive = add, negative = subtract
  type: 'sale' | 'return' | 'purchase' | 'adjust' | 'transfer' | 'opening';
  costMinor?: number;
  refType?: string;
  refId?: string;
  userId?: number;
  notes?: string;
  allowNegativeStock?: boolean;
}

export interface StockAdjustResult {
  success: boolean;
  movementId?: number;
  newStock?: number;
  error?: string;
}

export function createStockService(db: SqlDatabase) {
  const products = new ProductRepository(db);

  function adjust(opts: StockAdjustOptions): StockAdjustResult {
    const {
      productId,
      qtyChange,
      type,
      costMinor = 0,
      refType = 'manual',
      refId = '',
      userId,
      notes,
      allowNegativeStock = false,
    } = opts;

    const txn = db.transaction((): StockAdjustResult => {
      const product = products.getById(productId);
      if (!product) {
        throw new Error(`Product ${productId} not found`);
      }

      // SQLite returns snake_case columns; handle both forms
      const rawProduct = product as any;
      const currentStock: number = rawProduct.currentStock ?? rawProduct.current_stock ?? 0;
      const trackStockFlag: boolean = Boolean(rawProduct.trackStock ?? rawProduct.track_stock);

      // Enforce negative stock policy
      if (!allowNegativeStock && trackStockFlag && qtyChange < 0) {
        const newStock = currentStock + qtyChange;
        if (newStock < 0) {
          throw new Error(
            `Insufficient stock for "${rawProduct.name}": available ${currentStock}, requested ${Math.abs(qtyChange)}`
          );
        }
      }

      // Update products.current_stock
      products.adjustStock(productId, qtyChange);

      // Insert stock_movements row
      const movementId = products.insertStockMovement({
        productId,
        type,
        qty: qtyChange,
        costMinor,
        refType,
        refId,
        userId,
        notes,
      });

      // Audit log
      db.prepare(`
        INSERT INTO audit_log (user_id, action, entity, entity_id, details_after)
        VALUES (?, 'STOCK_ADJUST', 'products', ?, ?)
      `).run(
        userId ?? null,
        String(productId),
        JSON.stringify({ type, qtyChange, costMinor, refType, refId })
      );

      const updatedProduct = products.getById(productId) as any;
      const newStockVal: number = updatedProduct?.currentStock ?? updatedProduct?.current_stock ?? 0;
      return { success: true, movementId, newStock: newStockVal };
    });

    return txn();
  }

  function allocateFefoBatches(productId: number, qtyRequested: number): Array<{ batchId: number; batchNo: string; qty: number; costMinor: number; expiryDate?: string }> {
    const batches = db.prepare(`
      SELECT * FROM stock_batches
      WHERE product_id = ? AND qty > 0 AND deleted_at IS NULL
      ORDER BY expiry_date ASC, id ASC
    `).all(productId) as any[];

    const allocations: Array<{ batchId: number; batchNo: string; qty: number; costMinor: number; expiryDate?: string }> = [];
    let remaining = qtyRequested;

    for (const b of batches) {
      if (remaining <= 0) break;
      const take = Math.min(b.qty, remaining);
      allocations.push({
        batchId: b.id,
        batchNo: b.batch_no,
        qty: take,
        costMinor: b.cost_minor,
        expiryDate: b.expiry_date,
      });
      remaining -= take;
    }
    return allocations;
  }

  function getNearExpiryBatches(daysAhead = 30) {
    return db.prepare(`
      SELECT b.*, p.name as product_name, p.sku
      FROM stock_batches b
      JOIN products p ON b.product_id = p.id
      WHERE b.qty > 0 AND b.deleted_at IS NULL
        AND b.expiry_date IS NOT NULL
        AND date(b.expiry_date) <= date('now', '+' || ? || ' days')
      ORDER BY b.expiry_date ASC
    `).all(daysAhead);
  }

  function getBatchStockLevel(productId: number): number {
    const row = db.prepare(`
      SELECT COALESCE(SUM(qty), 0) as total FROM stock_batches WHERE product_id = ?
    `).get(productId) as { total: number };
    return row.total;
  }

  return { adjust, allocateFefoBatches, getNearExpiryBatches, getBatchStockLevel };
}

export type StockService = ReturnType<typeof createStockService>;
