// electron/db/repositories/productRepository.ts
import type { SqlDatabase } from '../database';
import type { Product, StockMovement } from '../../../shared/types';

export function mapProductRow(p: any): Product {
  if (!p) return p;
  const costMinor = Number(p.cost_minor ?? p.costMinor ?? 0);
  const salePriceMinor = Number(p.sale_price_minor ?? p.salePriceMinor ?? 0);
  const wholesalePriceMinor =
    p.wholesale_price_minor != null
      ? Number(p.wholesale_price_minor)
      : p.wholesalePriceMinor != null
        ? Number(p.wholesalePriceMinor)
        : undefined;
  const minPriceMinor =
    p.min_price_minor != null
      ? Number(p.min_price_minor)
      : p.minPriceMinor != null
        ? Number(p.minPriceMinor)
        : 0;
  const currentStock = Number(p.current_stock ?? p.currentStock ?? 0);
  const reorderLevel = Number(p.reorder_level ?? p.reorderLevel ?? 5);
  const taxRatePercent = Number(p.tax_rate_percent ?? p.taxRatePercent ?? 0);
  const trackStock = p.track_stock != null ? Boolean(p.track_stock) : Boolean(p.trackStock ?? true);
  const isActive = p.is_active != null ? Boolean(p.is_active) : Boolean(p.isActive ?? true);

  return {
    ...p,
    id: p.id,
    sku: p.sku || '',
    barcode: p.barcode || '',
    name: p.name || '',
    nameAlt: p.name_alt || p.nameAlt || '',
    categoryId: p.category_id ?? p.categoryId ?? 0,
    categoryName: p.category_name || p.categoryName || '',
    brandId: p.brand_id ?? p.brandId,
    unitId: p.unit_id ?? p.unitId,
    unitName: p.unit_name || p.unitName || 'pcs',
    pricingType: p.pricing_type || p.pricingType || 'standard',
    costMinor,
    salePriceMinor,
    wholesalePriceMinor,
    minPriceMinor,
    taxRatePercent,
    trackStock,
    currentStock,
    reorderLevel,
    isActive,
    image: p.image_path || p.thumb_path || p.image,
    imagePath: p.image_path || p.imagePath,
    thumbPath: p.thumb_path || p.thumbPath,
    // Keep snake_case aliases for any legacy backend consumers
    sale_price_minor: salePriceMinor,
    wholesale_price_minor: wholesalePriceMinor,
    current_stock: currentStock,
    cost_minor: costMinor,
    category_id: p.category_id ?? p.categoryId,
  };
}

export class ProductRepository {
  private _hasUnits: boolean | null = null;
  constructor(private readonly db: SqlDatabase) { }

  private hasUnits(): boolean {
    if (this._hasUnits !== null) return this._hasUnits;
    try {
      const res = this.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='units'").get();
      this._hasUnits = !!res;
    } catch {
      this._hasUnits = false;
    }
    return this._hasUnits;
  }

  private getSelectFields(): string {
    return this.hasUnits()
      ? 'p.*, c.name as category_name, u.name as unit_name'
      : 'p.*, c.name as category_name, NULL as unit_name';
  }

  private getJoinUnits(): string {
    return this.hasUnits() ? 'LEFT JOIN units u ON p.unit_id = u.id' : '';
  }

  getAll(): Product[] {
    const rows = this.db.prepare(`
      SELECT ${this.getSelectFields()}
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${this.getJoinUnits()}
      WHERE p.deleted_at IS NULL AND p.is_active = 1
      ORDER BY p.name ASC
    `).all() as any[];
    return rows.map(mapProductRow);
  }

  getById(id: number): Product | null {
    const row = this.db.prepare(`
      SELECT ${this.getSelectFields()}
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${this.getJoinUnits()}
      WHERE p.id = ? AND p.deleted_at IS NULL
    `).get(id) as any;
    return row ? mapProductRow(row) : null;
  }

  getByBarcode(barcode: string): Product | null {
    const direct = this.db.prepare(`
      SELECT ${this.getSelectFields()}
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${this.getJoinUnits()}
      WHERE (p.barcode = ? OR p.sku = ?) AND p.deleted_at IS NULL AND p.is_active = 1
    `).get(barcode, barcode) as any;
    if (direct) return mapProductRow(direct);

    // Check product_barcodes table
    const fromBarcodes = this.db.prepare(`
      SELECT ${this.getSelectFields()}
      FROM products p
      JOIN product_barcodes pb ON pb.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      ${this.getJoinUnits()}
      WHERE pb.barcode = ? AND p.deleted_at IS NULL AND p.is_active = 1
    `).get(barcode) as any;
    return fromBarcodes ? mapProductRow(fromBarcodes) : null;
  }

  search(query: string, categoryId?: number): Product[] {
    const params: any[] = [];
    let sql = `
      SELECT ${this.getSelectFields()}
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${this.getJoinUnits()}
      WHERE p.deleted_at IS NULL AND p.is_active = 1
    `;
    if (categoryId) {
      sql += ' AND p.category_id = ?';
      params.push(categoryId);
    }
    if (query?.trim()) {
      const q = `%${query.trim()}%`;
      sql += ' AND (p.name LIKE ? OR p.name_alt LIKE ? OR p.sku LIKE ? OR p.barcode LIKE ?)';
      params.push(q, q, q, q);
    }
    sql += ' ORDER BY p.name ASC LIMIT 150';
    const rows = this.db.prepare(sql).all(...params) as any[];
    return rows.map(mapProductRow);
  }

  getLowStock(): Product[] {
    const rows = this.db.prepare(`
      SELECT ${this.getSelectFields()}
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${this.getJoinUnits()}
      WHERE p.track_stock = 1
        AND p.current_stock <= p.reorder_level
        AND p.deleted_at IS NULL AND p.is_active = 1
      ORDER BY p.current_stock ASC
    `).all() as any[];
    return rows.map(mapProductRow);
  }

  create(data: Omit<Product, 'id'>): number {
    const info = this.db.prepare(`
      INSERT INTO products
        (sku, barcode, name, name_alt, category_id, brand_id, unit_id,
         cost_minor, sale_price_minor, min_price_minor, tax_rate_percent,
         track_stock, current_stock, reorder_level, image_path, thumb_path, is_active)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      data.sku,
      data.barcode || '',
      data.name,
      data.nameAlt ?? null,
      data.categoryId,
      data.brandId ?? null,
      data.unitId ?? null,
      data.costMinor,
      data.salePriceMinor,
      data.minPriceMinor ?? 0,
      data.taxRatePercent ?? 0,
      data.trackStock ? 1 : 0,
      data.currentStock ?? 0,
      data.reorderLevel ?? 5,
      data.imagePath ?? null,
      data.thumbPath ?? null,
      data.isActive !== false ? 1 : 0
    );
    return Number(info.lastInsertRowid);
  }

  update(id: number, data: Partial<Product>): boolean {
    this.db.prepare(`
      UPDATE products SET
        name        = COALESCE(?, name),
        name_alt    = COALESCE(?, name_alt),
        sku         = COALESCE(?, sku),
        barcode     = COALESCE(?, barcode),
        category_id = COALESCE(?, category_id),
        cost_minor  = COALESCE(?, cost_minor),
        sale_price_minor = COALESCE(?, sale_price_minor),
        wholesale_price_minor = COALESCE(?, wholesale_price_minor),
        min_price_minor  = COALESCE(?, min_price_minor),
        tax_rate_percent = COALESCE(?, tax_rate_percent),
        current_stock    = COALESCE(?, current_stock),
        reorder_level    = COALESCE(?, reorder_level),
        image_path  = CASE WHEN ? = '__CLEAR__' THEN NULL ELSE COALESCE(?, image_path) END,
        thumb_path  = CASE WHEN ? = '__CLEAR__' THEN NULL ELSE COALESCE(?, thumb_path) END,
        updated_at  = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.name ?? null,
      data.nameAlt ?? null,
      data.sku ?? null,
      data.barcode ?? null,
      data.categoryId ?? null,
      data.costMinor ?? null,
      data.salePriceMinor ?? null,
      data.wholesalePriceMinor ?? null,
      data.minPriceMinor ?? null,
      data.taxRatePercent ?? null,
      data.currentStock ?? null,
      data.reorderLevel ?? null,
      data.imagePath === '' ? '__CLEAR__' : null,
      data.imagePath === '' ? null : (data.imagePath ?? null),
      data.thumbPath === '' ? '__CLEAR__' : null,
      data.thumbPath === '' ? null : (data.thumbPath ?? null),
      id
    );
    return true;
  }

  softDelete(id: number): boolean {
    this.db.prepare(`
      UPDATE products SET is_active = 0, deleted_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(id);
    return true;
  }

  adjustStock(productId: number, qtyDelta: number): void {
    this.db.prepare(`
      UPDATE products SET current_stock = current_stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(qtyDelta, productId);
  }

  getStockMovements(productId: number, limit = 50): StockMovement[] {
    return this.db.prepare(`
      SELECT sm.*, u.name as user_name
      FROM stock_movements sm
      LEFT JOIN users u ON sm.user_id = u.id
      WHERE sm.product_id = ?
      ORDER BY sm.created_at DESC
      LIMIT ?
    `).all(productId, limit) as StockMovement[];
  }

  insertStockMovement(movement: Omit<StockMovement, 'id'>): number {
    const info = this.db.prepare(`
      INSERT INTO stock_movements (product_id, type, qty, cost_minor, ref_type, ref_id, user_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      movement.productId,
      movement.type,
      movement.qty,
      movement.costMinor,
      movement.refType,
      movement.refId,
      movement.userId ?? null,
      movement.notes ?? null
    );
    return Number(info.lastInsertRowid);
  }
}
