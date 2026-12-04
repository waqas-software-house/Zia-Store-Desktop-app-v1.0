// shared/tax.ts - Shared tax calculation rules
import { roundMinor } from './money';

export interface TaxCalculationResult {
  taxableAmountMinor: number;
  taxMinor: number;
  effectiveRatePercent: number;
}

/**
 * Calculates line or invoice tax using integer minor units.
 * tax = round(taxableAmount * (ratePercent / 100))
 */
export function calculateTax(
  taxableAmountMinor: number,
  taxRatePercent: number,
  isFiler: boolean = false,
  filerDiscountPercent: number = 0
): TaxCalculationResult {
  if (taxRatePercent <= 0 || taxableAmountMinor <= 0) {
    return {
      taxableAmountMinor,
      taxMinor: 0,
      effectiveRatePercent: 0,
    };
  }

  // Adjust rate if tax discount applies for active Filers
  let effectiveRate = taxRatePercent;
  if (isFiler && filerDiscountPercent > 0) {
    effectiveRate = Math.max(0, taxRatePercent - filerDiscountPercent);
  }

  const taxMinor = roundMinor((taxableAmountMinor * effectiveRate) / 100);

  return {
    taxableAmountMinor,
    taxMinor,
    effectiveRatePercent: effectiveRate,
  };
}
