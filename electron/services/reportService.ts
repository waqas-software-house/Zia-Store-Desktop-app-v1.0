// electron/services/reportService.ts - Sales, stock, profit/loss, and staff reports
import type { SqlDatabase } from '../db/database';

export class ReportService {
  constructor(private db: SqlDatabase) {}

  public getSalesSummary(fromDate: string, toDate: string) {
    return this.db.prepare(`
      SELECT
        COUNT(*) as total_invoices,
        COALESCE(SUM(grand_total_minor), 0) as gross_sales_minor,
        COALESCE(SUM(discount_minor), 0) as total_discount_minor,
        COALESCE(SUM(tax_minor), 0) as total_tax_minor,
        COALESCE(SUM(paid_minor), 0) as total_collected_minor,
        COALESCE(SUM(balance_minor), 0) as total_outstanding_minor
      FROM invoices
      WHERE status = 'completed' AND deleted_at IS NULL
        AND date(date) BETWEEN ? AND ?
    `).get(fromDate, toDate);
  }

  public getTopProducts(fromDate: string, toDate: string, limit = 20) {
    return this.db.prepare(`
      SELECT
        p.id, p.sku, p.name, p.name_alt,
        SUM(ii.qty) as total_qty_sold,
        SUM(ii.line_total_minor) as total_revenue_minor,
        SUM(ii.qty * ii.cost_minor) as total_cost_minor,
        SUM(ii.line_total_minor) - SUM(ii.qty * ii.cost_minor) as gross_profit_minor
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.id
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.status = 'completed' AND i.deleted_at IS NULL
        AND date(i.date) BETWEEN ? AND ?
      GROUP BY p.id
      ORDER BY total_revenue_minor DESC
      LIMIT ?
    `).all(fromDate, toDate, limit);
  }

  public getProfitLoss(fromDate: string, toDate: string) {
    const sales = this.db.prepare(`
      SELECT
        COALESCE(SUM(ii.line_total_minor), 0) as revenue_minor,
        COALESCE(SUM(ii.qty * ii.cost_minor), 0) as cogs_minor
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.status = 'completed' AND i.deleted_at IS NULL
        AND date(i.date) BETWEEN ? AND ?
    `).get(fromDate, toDate) as any;

    const expenses = this.db.prepare(`
      SELECT COALESCE(SUM(amount_minor), 0) as total_minor
      FROM expenses WHERE date(expense_date) BETWEEN ? AND ?
    `).get(fromDate, toDate) as any;

    let returnsMinor = 0;
    try {
      const srCols = (this.db.prepare('PRAGMA table_info(sales_returns)').all() as any[]).map((c) => c.name);
      const amtCol = srCols.includes('refund_minor') ? 'refund_minor' : 'total_refund_minor';
      const delClause = srCols.includes('deleted_at') ? 'AND deleted_at IS NULL' : '';
      const returns = this.db.prepare(`
        SELECT COALESCE(SUM(${amtCol}), 0) as total_minor
        FROM sales_returns WHERE 1=1 ${delClause} AND date(created_at) BETWEEN ? AND ?
      `).get(fromDate, toDate) as any;
      returnsMinor = returns?.total_minor ?? 0;
    } catch {
      returnsMinor = 0;
    }

    const revenueMinor = (sales?.revenue_minor ?? 0) - returnsMinor;
    const cogsMinor = sales?.cogs_minor ?? 0;
    const grossProfitMinor = revenueMinor - cogsMinor;
    const operatingExpensesMinor = expenses?.total_minor ?? 0;
    const netProfitMinor = grossProfitMinor - operatingExpensesMinor;

    return {
      revenueMinor,
      cogsMinor,
      grossProfitMinor,
      grossMarginPercent: revenueMinor > 0 ? Math.round((grossProfitMinor / revenueMinor) * 10000) / 100 : 0,
      operatingExpensesMinor,
      netProfitMinor,
      netMarginPercent: revenueMinor > 0 ? Math.round((netProfitMinor / revenueMinor) * 10000) / 100 : 0,
    };
  }

  public getLowStockReport(threshold?: number) {
    return this.db.prepare(`
      SELECT p.id, p.sku, p.name, p.name_alt, p.current_stock, p.reorder_level,
             c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = 1 AND p.deleted_at IS NULL
        AND p.track_stock = 1
        AND p.current_stock <= COALESCE(?, p.reorder_level)
      ORDER BY p.current_stock ASC
    `).all(threshold ?? null);
  }

  public getCustomerAgeing(asOfDate?: string) {
    const date = asOfDate || new Date().toISOString().slice(0, 10);
    return this.db.prepare(`
      SELECT
        c.id, c.name, c.phone,
        COALESCE(c.current_balance_minor, 0) as balance_minor,
        c.credit_limit_minor,
        c.due_days,
        MIN(i.date) as oldest_invoice_date,
        julianday(?) - julianday(MIN(i.date)) as days_outstanding
      FROM customers c
      JOIN invoices i ON i.customer_id = c.id AND i.balance_minor > 0 AND i.status = 'completed'
      WHERE c.is_active = 1 AND c.current_balance_minor > 0
      GROUP BY c.id
      ORDER BY days_outstanding DESC
    `).all(date);
  }

  public getDailySalesTrend(days = 30) {
    return this.db.prepare(`
      SELECT
        date(date) as sale_date,
        COUNT(*) as invoice_count,
        COALESCE(SUM(grand_total_minor), 0) as total_sales_minor,
        COALESCE(SUM(paid_minor), 0) as collected_minor
      FROM invoices
      WHERE status = 'completed' AND deleted_at IS NULL
        AND date(date) >= date('now', '-' || ? || ' days')
      GROUP BY date(date)
      ORDER BY sale_date DESC
    `).all(days);
  }
}

export function createReportService(db: SqlDatabase) {
  return new ReportService(db);
}
