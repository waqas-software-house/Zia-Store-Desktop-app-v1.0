// shared/money.ts - High-precision integer minor-unit money & invoice calculations

/** Round to nearest integer (correct half-up for financial calc) */
export function roundMinor(n: number): number {
  return Math.round(n);
}

export interface LineCalculationInput {
  qty: number;
  rateMinor: number;
  lineDiscountMinor?: number;
  taxRatePercent?: number;
}

export interface LineCalculationResult {
  lineSubTotalMinor: number; // qty * rate
  lineDiscountMinor: number;
  lineTaxMinor: number;
  lineTotalMinor: number; // qty * rate - discount + tax
}

export interface InvoiceCalculationInput {
  items: Array<{
    qty: number;
    rateMinor: number;
    lineDiscountMinor?: number;
    lineTaxMinor?: number;
    lineTotalMinor?: number;
  }>;
  overallDiscountMinor?: number;
  taxRatePercent?: number;
}

export interface InvoiceCalculationResult {
  totalQty: number;
  subTotalMinor: number;
  discountMinor: number;
  taxRatePercent: number;
  taxMinor: number;
  grandTotalMinor: number;
}

/**
 * Convert major currency units (e.g. 3099.00 PKR) to integer minor units (e.g. 309900 paisa)
 */
export function toMinor(amount: number | string): number {
  if (typeof amount === 'string') {
    const clean = amount.replace(/[^0-9.-]/g, '');
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : Math.round(num * 100);
  }
  return Math.round(amount * 100);
}

/**
 * Convert integer minor units back to major units (e.g. 309900 -> 3099)
 */
export function toMajor(minor: number): number {
  return (minor || 0) / 100;
}

/**
 * Format minor units into clean display string
 * e.g. 309900 -> "3099.00" or without decimals "3099"
 */
export function formatMoney(minor: number, decimals: number = 2): string {
  const major = toMajor(minor);
  return major.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format specifically for the POS summary (matches screenshot integer or 2 decimal display)
 */
export function formatPosNumber(val: number, isQty: boolean = false): string {
  if (isQty) {
    return val.toFixed(2);
  }
  const major = toMajor(val);
  // If whole number, format without .00 for compact tags like Grand Total: 30989
  return Number.isInteger(major)
    ? major.toLocaleString('en-US')
    : major.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Calculate single line item values:
 * line_total = (qty * rate) - line_discount + line_tax
 */
export function calculateLineTotal(input: LineCalculationInput): LineCalculationResult {
  const qty = Math.max(0, Number(input.qty) || 0);
  const rateMinor = Math.max(0, Math.round(Number(input.rateMinor) || 0));
  const taxRatePercent = Math.max(0, Number(input.taxRatePercent) || 0);

  const lineSubTotalMinor = Math.round(qty * rateMinor);
  // Prevent negative or excessive line discounts (> line subtotal)
  const lineDiscountMinor = Math.min(
    lineSubTotalMinor,
    Math.max(0, Math.round(Number(input.lineDiscountMinor) || 0))
  );
  const taxableBase = Math.max(0, lineSubTotalMinor - lineDiscountMinor);
  const lineTaxMinor = taxRatePercent > 0 ? Math.round((taxableBase * taxRatePercent) / 100) : 0;
  const lineTotalMinor = Math.max(0, taxableBase + lineTaxMinor);

  return {
    lineSubTotalMinor,
    lineDiscountMinor,
    lineTaxMinor,
    lineTotalMinor,
  };
}

/**
 * Calculate complete invoice totals:
 * Sums all line totals, clamps line & overall discounts safely (no negative totals or duplicate deductions),
 * and computes VAT/tax on the post-discount taxable base.
 */
export function calculateInvoiceTotals(input: InvoiceCalculationInput): InvoiceCalculationResult {
  const { items, overallDiscountMinor = 0, taxRatePercent = 0 } = input;

  let totalQty = 0;
  let subTotalMinor = 0;
  let linesDiscountMinor = 0;
  let linesTaxMinor = 0;

  for (const item of items) {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Math.round(Number(item.rateMinor) || 0));
    const lineSub = Math.round(qty * rate);
    const lineDiscount = Math.min(lineSub, Math.max(0, Math.round(Number(item.lineDiscountMinor) || 0)));

    totalQty += qty;
    subTotalMinor += lineSub;
    linesDiscountMinor += lineDiscount;

    if (item.lineTaxMinor) {
      linesTaxMinor += Math.round(item.lineTaxMinor);
    }
  }

  const remainingAfterLines = Math.max(0, subTotalMinor - linesDiscountMinor);
  const clampedOverallDiscount = Math.min(remainingAfterLines, Math.max(0, Math.round(overallDiscountMinor)));
  const totalDiscountMinor = linesDiscountMinor + clampedOverallDiscount;
  const taxableAmount = Math.max(0, subTotalMinor - totalDiscountMinor);

  // Always compute VAT on post-discount taxable amount when invoice taxRatePercent > 0
  const taxMinor =
    taxRatePercent > 0
      ? Math.round((taxableAmount * taxRatePercent) / 100)
      : linesTaxMinor;

  const grandTotalMinor = Math.max(0, taxableAmount + taxMinor);

  return {
    totalQty: Number(totalQty.toFixed(2)),
    subTotalMinor,
    discountMinor: totalDiscountMinor,
    taxRatePercent,
    taxMinor,
    grandTotalMinor,
  };
}
