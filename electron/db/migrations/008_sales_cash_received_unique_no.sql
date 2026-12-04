-- Migration 008: Unique Invoice Constraint, Cash Received & Change Returned Columns, and Sales View

-- 1. Ensure unique constraint on invoice series and invoice number
CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_series_no ON invoices(series, invoice_no);

-- 2. Sales view for unified query compatibility
CREATE VIEW IF NOT EXISTS sales AS
SELECT
  id,
  uuid,
  invoice_no,
  series,
  date,
  customer_id,
  status,
  total_qty,
  sub_total_minor,
  discount_minor,
  tax_rate_percent,
  tax_minor,
  grand_total_minor,
  paid_minor,
  balance_minor,
  payment_type,
  user_id,
  shift_id,
  register_session_id,
  cashier_name,
  notes,
  created_at,
  updated_at,
  COALESCE(cash_received_minor, paid_minor, grand_total_minor, 0) as cash_received_minor,
  COALESCE(change_returned_minor, 0) as change_returned_minor,
  COALESCE(cash_received, CAST(ROUND(COALESCE(cash_received_minor, paid_minor, grand_total_minor, 0) / 100) AS INTEGER)) as cash_received,
  COALESCE(change_returned, CAST(ROUND(COALESCE(change_returned_minor, 0) / 100) AS INTEGER)) as change_returned,
  COALESCE(payment_method, payment_type, 'cash') as payment_method
FROM invoices;
