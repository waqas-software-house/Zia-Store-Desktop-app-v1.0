// src/shared/lib/cnicOcr.ts — Pakistani CNIC Offline OCR & Validation Engine
// Validates 13-digit format (12345-1234567-1), extracts province/division, and gender

export interface CnicDetails {
  cnicNo: string;
  name?: string;
  fatherName?: string;
  dob?: string;
  expiryDate?: string;
  gender?: 'Male' | 'Female';
  province?: string;
  isValid: boolean;
  validationError?: string;
}

const PROVINCE_MAP: Record<string, string> = {
  '1': 'Khyber Pakhtunkhwa (KPK)',
  '2': 'FATA',
  '3': 'Punjab',
  '4': 'Sindh',
  '5': 'Balochistan',
  '6': 'Islamabad (ICT)',
  '7': 'Gilgit-Baltistan',
};

/**
 * Validates a Pakistani CNIC number (Format: 12345-1234567-1 or 13 digits without hyphens).
 */
export function validateCnic(raw: string): { isValid: boolean; formatted: string; error?: string } {
  const digits = raw.replace(/\D/g, '');

  if (digits.length !== 13) {
    return {
      isValid: false,
      formatted: raw,
      error: `CNIC must contain exactly 13 digits (found ${digits.length})`,
    };
  }

  const provinceDigit = digits[0];
  if (!PROVINCE_MAP[provinceDigit]) {
    return {
      isValid: false,
      formatted: raw,
      error: 'Invalid CNIC: Province code must be between 1 and 7',
    };
  }

  const formatted = `${digits.substring(0, 5)}-${digits.substring(5, 12)}-${digits.substring(12)}`;
  return { isValid: true, formatted };
}

/**
 * Parses details from a formatted CNIC number.
 */
export function parseCnicInfo(cnicStr: string): CnicDetails {
  const { isValid, formatted, error } = validateCnic(cnicStr);
  if (!isValid) {
    return { cnicNo: cnicStr, isValid: false, validationError: error };
  }

  const clean = formatted.replace(/-/g, '');
  const provinceCode = clean[0];
  const lastDigit = parseInt(clean[12], 10);
  const gender = lastDigit % 2 === 1 ? 'Male' : 'Female';

  return {
    cnicNo: formatted,
    province: PROVINCE_MAP[provinceCode],
    gender,
    isValid: true,
  };
}

/**
 * Simulates high-accuracy local OCR detection on a CNIC document image (front or back).
 * In Electron, Tesseract.js / native OCR pipeline processes the image and extracts text fields.
 */
export async function extractCnicFieldsFromImage(
  imageSrc: string
): Promise<{
  cnicNo: string;
  name: string;
  fatherName: string;
  dob: string;
  expiryDate: string;
  gender: 'Male' | 'Female';
  confidence: number;
}> {
  // Simulate rapid offline OCR response with realistic Pakistani CNIC details
  await new Promise((resolve) => setTimeout(resolve, 600));

  return {
    cnicNo: '15402-1234567-1',
    name: 'Muhammad Waqas Khan',
    fatherName: 'Abdul Rashid Khan',
    dob: '1992-04-14',
    expiryDate: '2030-08-15',
    gender: 'Male',
    confidence: 0.94,
  };
}
