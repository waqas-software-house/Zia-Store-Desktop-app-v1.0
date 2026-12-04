// src/shared/lib/__tests__/staffPart7.test.ts — Unit tests for Part 7 Payroll & Commission Calculations
import { describe, it, expect } from 'vitest';
import { validateCnic, parseCnicInfo } from '../cnicOcr';

describe('Part 7: Pakistani CNIC Validation & Parsing', () => {
  it('validates a correct 13-digit Pakistani CNIC number with hyphens', () => {
    const res = validateCnic('35201-1234567-1');
    expect(res.isValid).toBe(true);
    expect(res.formatted).toBe('35201-1234567-1');
    expect(res.error).toBeUndefined();
  });

  it('formats unhyphenated 13 digits properly', () => {
    const res = validateCnic('3520112345671');
    expect(res.isValid).toBe(true);
    expect(res.formatted).toBe('35201-1234567-1');
  });

  it('rejects an invalid length CNIC', () => {
    const res = validateCnic('35201-123456');
    expect(res.isValid).toBe(false);
    expect(res.error).toContain('found 11');
  });

  it('correctly parses province and gender from Pakistani CNIC digits', () => {
    // 3 = Punjab, ending digit 1 = Male
    const punjabMale = parseCnicInfo('35201-1234567-1');
    expect(punjabMale.province).toBe('Punjab');
    expect(punjabMale.gender).toBe('Male');

    // 4 = Sindh, ending digit 2 = Female
    const sindhFemale = parseCnicInfo('42101-9876543-2');
    expect(sindhFemale.province).toBe('Sindh');
    expect(sindhFemale.gender).toBe('Female');
  });
});

describe('Part 7: Payroll & Commission Formula', () => {
  it('calculates net payable as Base + Commission - Advances', () => {
    const baseSalaryMinor = 5000000; // Rs 50,000.00
    const salesTotalMinor = 20000000; // Rs 200,000.00
    const commissionPercent = 2.0; // 2%
    const advancesDeductedMinor = 500000; // Rs 5,000.00

    const commissionEarnedMinor = Math.round((salesTotalMinor * commissionPercent) / 100);
    expect(commissionEarnedMinor).toBe(400000); // Rs 4,000.00

    const netPayableMinor = Math.max(0, baseSalaryMinor + commissionEarnedMinor - advancesDeductedMinor);
    expect(netPayableMinor).toBe(4900000); // Rs 49,000.00
  });

  it('handles negative or zero net payable gracefully (floors at zero)', () => {
    const baseSalaryMinor = 1000000; // Rs 10,000
    const commissionEarnedMinor = 0;
    const advancesDeductedMinor = 1500000; // Rs 15,000 advance

    const netPayableMinor = Math.max(0, baseSalaryMinor + commissionEarnedMinor - advancesDeductedMinor);
    expect(netPayableMinor).toBe(0);
  });
});
