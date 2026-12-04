// src/shared/lib/__tests__/posPart4.test.ts — Unit tests for Scale EAN-13, Promotions & Calculations
import { describe, it, expect } from 'vitest';
import { parseScaleBarcode } from '../scaleBarcode';
import { evaluatePromotions, getTierRateMinor, type PromotionRule } from '../promotions';
import { toMinor } from '../../../../shared/money';
import type { Product, InvoiceItem } from '../../../../shared/types';

describe('Scale / Weighted EAN-13 Barcode Parser', () => {
  it('identifies standard non-scale barcodes', () => {
    const res = parseScaleBarcode('0401');
    expect(res.isScaleBarcode).toBe(false);
    expect(res.itemCode).toBe('0401');

    const resEan = parseScaleBarcode('8964000123456');
    expect(resEan.isScaleBarcode).toBe(false);
  });

  it('parses weight-embedded EAN-13 with prefix 20 (grams -> kg)', () => {
    // 20 [item 00123] [weight 01450 = 1.450 kg] [chk 5]
    const barcode = '2000123014505';
    const res = parseScaleBarcode(barcode);

    expect(res.isScaleBarcode).toBe(true);
    expect(res.itemCode).toBe('00123');
    expect(res.weightGrams).toBe(1450);
    expect(res.weightKg).toBe(1.45);
  });

  it('parses weight-embedded EAN-13 with prefix 21', () => {
    // 21 [item 09999] [weight 00500 = 0.500 kg] [chk 1]
    const barcode = '2109999005001';
    const res = parseScaleBarcode(barcode);

    expect(res.isScaleBarcode).toBe(true);
    expect(res.itemCode).toBe('09999');
    expect(res.weightGrams).toBe(500);
    expect(res.weightKg).toBe(0.5);
  });

  it('parses price-embedded EAN-13 with prefix 22', () => {
    // 22 [item 00456] [price 00850 = 850 paisa] [chk 0]
    const barcode = '2200456008500';
    const res = parseScaleBarcode(barcode);

    expect(res.isScaleBarcode).toBe(true);
    expect(res.itemCode).toBe('00456');
    expect(res.embeddedPriceMinor).toBe(850);
  });
});

describe('Promotions & Price Tiers Engine', () => {
  const dummyProduct: Product = {
    id: 10,
    name: 'Sample Oil',
    sku: 'SKU-10',
    barcode: '123456',
    categoryId: 1,
    costMinor: toMinor(800),
    salePriceMinor: toMinor(1000),
    taxRatePercent: 0,
    trackStock: true,
    currentStock: 50,
    reorderLevel: 5,
    isActive: true,
  };

  it('calculates rates across Retail, Wholesale, and Special price tiers', () => {
    const retailRate = getTierRateMinor(dummyProduct, 'retail');
    expect(retailRate).toBe(toMinor(1000));

    const wholesaleRate = getTierRateMinor(dummyProduct, 'wholesale');
    expect(wholesaleRate).toBe(toMinor(850)); // 85% of retail

    const specialRate = getTierRateMinor(dummyProduct, 'special');
    expect(specialRate).toBe(toMinor(900)); // 90% of retail
  });

  it('evaluates volume discounts when subtotal threshold is reached', () => {
    const rules: PromotionRule[] = [
      {
        id: 'promo-vol',
        name: 'Spend 5,000 get 250 off',
        type: 'volume_discount',
        isActive: true,
        minSubtotalMinor: toMinor(5000),
        rewardDiscountMinor: toMinor(250),
      },
    ];

    const items: InvoiceItem[] = [
      {
        productId: 10,
        description: 'Sample Oil',
        qty: 6,
        rateMinor: toMinor(1000),
        costMinor: toMinor(800),
        lineDiscountMinor: 0,
        lineTaxMinor: 0,
        lineTotalMinor: toMinor(6000),
      },
    ];

    const subTotalMinor = toMinor(6000);
    const evalRes = evaluatePromotions(items, subTotalMinor, rules);

    expect(evalRes.promotionalDiscountMinor).toBe(toMinor(250));
    expect(evalRes.appliedPromotions).toHaveLength(1);
    expect(evalRes.appliedPromotions[0].name).toBe('Spend 5,000 get 250 off');
  });

  it('evaluates Buy X Get Y promotion rules', () => {
    const rules: PromotionRule[] = [
      {
        id: 'b2g1',
        name: 'Buy 2 Get 1 Free',
        type: 'buy_x_get_y',
        isActive: true,
        buyProductId: 10,
        buyQty: 2,
        getProductId: 10,
        getQty: 1,
        discountPercent: 100,
      },
    ];

    const items: InvoiceItem[] = [
      {
        productId: 10,
        description: 'Sample Oil',
        qty: 4,
        rateMinor: toMinor(1000),
        costMinor: toMinor(800),
        lineDiscountMinor: 0,
        lineTaxMinor: 0,
        lineTotalMinor: toMinor(4000),
      },
    ];

    const evalRes = evaluatePromotions(items, toMinor(4000), rules);
    // 4 items / 2 bundle size = 2 free units = 2 * 1000 PKR = 2000 PKR discount
    expect(evalRes.promotionalDiscountMinor).toBe(toMinor(2000));
  });
});
