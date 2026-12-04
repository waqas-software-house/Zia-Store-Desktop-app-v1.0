// src/shared/lib/scaleBarcode.ts — Scale/weighted EAN-13 barcode parser
// Parses retail scale barcodes (Prefix 20, 21, 22, 02)

export interface ParsedScaleBarcode {
  isScaleBarcode: boolean;
  rawCode: string;
  itemCode: string;
  weightKg?: number; // e.g., 1.45 kg
  weightGrams?: number; // e.g., 1450 g
  embeddedPriceMinor?: number; // if scale embeds price instead of weight
}

/**
 * Checks if a barcode matches EAN-13 scale format and extracts the item code and weight/quantity.
 * Format: [2 digits prefix][5 digits item code][5 digits weight/price][1 digit checksum]
 * Total 13 digits.
 */
export function parseScaleBarcode(code: string): ParsedScaleBarcode {
  const clean = code.trim();

  // Must be 13 digits
  if (!/^\d{13}$/.test(clean)) {
    return { isScaleBarcode: false, rawCode: clean, itemCode: clean };
  }

  const prefix = clean.substring(0, 2);
  const scalePrefixes = ['20', '21', '22', '02'];

  if (!scalePrefixes.includes(prefix)) {
    return { isScaleBarcode: false, rawCode: clean, itemCode: clean };
  }

  const itemCode = clean.substring(2, 7); // 5 digits item code
  const valueField = clean.substring(7, 12); // 5 digits value
  const numValue = parseInt(valueField, 10);

  if (isNaN(numValue)) {
    return { isScaleBarcode: false, rawCode: clean, itemCode: clean };
  }

  // Prefix 20 and 21 typically represent weight in grams (e.g. 01250 = 1.250 kg)
  if (prefix === '20' || prefix === '21') {
    const weightGrams = numValue;
    const weightKg = parseFloat((numValue / 1000).toFixed(3));
    return {
      isScaleBarcode: true,
      rawCode: clean,
      itemCode,
      weightGrams,
      weightKg,
    };
  }

  // Prefix 22 typically represents price embedded in minor units
  if (prefix === '22' || prefix === '02') {
    return {
      isScaleBarcode: true,
      rawCode: clean,
      itemCode,
      embeddedPriceMinor: numValue,
      weightKg: 1, // Default 1 unit if price-embedded
    };
  }

  return { isScaleBarcode: false, rawCode: clean, itemCode: clean };
}
