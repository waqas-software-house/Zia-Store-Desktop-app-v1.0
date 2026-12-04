// electron/services/taxService.ts - VAT, GST & Pakistani Filer/Non-Filer Tax Rules
import type { SqlDatabase } from '../db/database';

export interface TaxCalculationResult {
  taxRatePercent: number;
  taxMinor: number;
  filerStatus: 'Filer' | 'Non-Filer';
  withholdingMinor: number;
}

export class TaxService {
  constructor(private db: SqlDatabase) {}

  /**
   * Calculate applicable sales tax and withholding based on customer filer status
   */
  public calculateTax(
    subTotalAfterDiscountMinor: number,
    baseTaxRatePercent: number,
    customerTaxStatus: 'Filer' | 'Non-Filer' = 'Non-Filer'
  ): TaxCalculationResult {
    // Non-Filers in Pakistan are subjected to additional withholding surcharge (e.g. +2% or +2.5%)
    const nonFilerSurchargePercent = customerTaxStatus === 'Non-Filer' ? 2.0 : 0.0;
    const effectiveRate = baseTaxRatePercent + nonFilerSurchargePercent;

    const baseTaxMinor = Math.round((subTotalAfterDiscountMinor * baseTaxRatePercent) / 100);
    const withholdingMinor = Math.round((subTotalAfterDiscountMinor * nonFilerSurchargePercent) / 100);
    const totalTaxMinor = baseTaxMinor + withholdingMinor;

    return {
      taxRatePercent: effectiveRate,
      taxMinor: totalTaxMinor,
      filerStatus: customerTaxStatus,
      withholdingMinor,
    };
  }

  public getCustomerTaxStatus(customerId: number): 'Filer' | 'Non-Filer' {
    const cust = this.db.prepare('SELECT tax_status FROM customers WHERE id = ?').get(customerId) as any;
    return cust?.tax_status === 'Filer' ? 'Filer' : 'Non-Filer';
  }
}

export function createTaxService(db: SqlDatabase) {
  return new TaxService(db);
}
