// src/shared/lib/__tests__/hardwarePhase4.test.ts — Tests for Weighing Scale Driver & Code-128B Encoder
import { describe, it, expect } from 'vitest';
import { parseScaleFrame, calculateWeightedPriceMinor } from '../weighingScale';
import { encodeCode128B } from '../code128Svg';
import { toMinor } from '../../../../shared/money';

describe('Digital Weighing Scale Serial Parser', () => {
  it('parses stable CAS / Toledo kg frames', () => {
    const res = parseScaleFrame('ST,GS,+001.450kg\r\n');
    expect(res).not.toBeNull();
    expect(res!.weightKg).toBe(1.45);
    expect(res!.stable).toBe(true);
    expect(res!.unit).toBe('kg');
  });

  it('flags unstable / motion frames accurately', () => {
    const res = parseScaleFrame('US,NT,+  2.350 kg');
    expect(res).not.toBeNull();
    expect(res!.weightKg).toBe(2.35);
    expect(res!.stable).toBe(false);
  });

  it('converts gram frames to kilograms', () => {
    const res = parseScaleFrame('ST,GS,+00750g');
    expect(res).not.toBeNull();
    expect(res!.weightKg).toBe(0.75);
    expect(res!.unit).toBe('g');
  });

  it('calculates weighted price in minor units (paisa)', () => {
    // 1.5 kg at Rs 600/kg = Rs 900 (90000 paisa)
    expect(calculateWeightedPriceMinor(1.5, toMinor(600))).toBe(toMinor(900));
    expect(calculateWeightedPriceMinor(0, toMinor(600))).toBe(0);
  });
});

describe('ISO/IEC 15417 Code-128B SVG Barcode Encoder', () => {
  it('encodes numeric and alphanumeric SKUs with valid quiet zones and stop bars', () => {
    const encoded = encodeCode128B('ZIA-0401');
    expect(encoded.value).toBe('ZIA-0401');
    expect(encoded.bars.length).toBeGreaterThan(20);
    expect(encoded.bars[0].x).toBe(10); // 10-module left quiet zone
    // Total width = 10 (left) + (11 * (start + 8 chars + check)) + 13 (stop) + 10 (right) = 143
    expect(encoded.totalWidth).toBe(143);
  });

  it('falls back safely on empty input', () => {
    const encoded = encodeCode128B('');
    expect(encoded.value).toBe('0000');
    expect(encoded.bars.length).toBeGreaterThan(10);
  });
});
