// src/shared/lib/promotions.ts — Promotions, Combos & Price Tiers Engine
import type { InvoiceItem, Product } from '../../../shared/types';
import { toMinor } from '../../../shared/money';

export type PromotionType = 'buy_x_get_y' | 'category_percent' | 'volume_discount' | 'time_based';

export interface PromotionRule {
  id: string;
  name: string;
  type: PromotionType;
  isActive: boolean;
  // Buy X Get Y
  buyProductId?: number;
  buyQty?: number;
  getProductId?: number;
  getQty?: number;
  discountPercent?: number; // 100 for free
  // Category %
  categoryId?: number;
  percentOff?: number;
  // Volume discount
  minSubtotalMinor?: number;
  rewardDiscountMinor?: number;
  // Time-based
  startHour?: number; // 0-23
  endHour?: number; // 0-23
}

export type PriceTier = 'retail' | 'wholesale' | 'special';

/**
 * Returns adjusted unit price for a given price tier.
 * Retail: standard price
 * Wholesale: typically cost + 15% or 85% of retail price
 * Special: 90% of retail price
 */
export function getTierRateMinor(product: Product, tier: PriceTier): number {
  if (tier === 'retail') {
    return product.salePriceMinor;
  }
  if (tier === 'wholesale') {
    if (product.wholesalePriceMinor && product.wholesalePriceMinor > 0) {
      return product.wholesalePriceMinor;
    }
    // Fallback: 85% of retail or cost
    const wholesale = Math.round(product.salePriceMinor * 0.85);
    return Math.max(wholesale, product.costMinor);
  }
  if (tier === 'special') {
    const special = Math.round(product.salePriceMinor * 0.90);
    return Math.max(special, product.costMinor);
  }
  return product.salePriceMinor;
}

/**
 * Evaluates active promotions against current invoice items and returns total discount minor.
 */
export function evaluatePromotions(
  items: InvoiceItem[],
  subTotalMinor: number,
  rules: PromotionRule[]
): {
  promotionalDiscountMinor: number;
  appliedPromotions: { ruleId: string; name: string; discountMinor: number }[];
} {
  let totalPromoDiscount = 0;
  const applied: { ruleId: string; name: string; discountMinor: number }[] = [];
  const currentHour = new Date().getHours();

  for (const rule of rules) {
    if (!rule.isActive) continue;

    // Time-based check
    if (rule.type === 'time_based') {
      if (
        rule.startHour !== undefined &&
        rule.endHour !== undefined &&
        (currentHour < rule.startHour || currentHour >= rule.endHour)
      ) {
        continue;
      }
    }

    // 1. Buy X Get Y
    if (rule.type === 'buy_x_get_y' && rule.buyProductId && rule.buyQty && rule.getQty) {
      const buyItem = items.find((i) => i.productId === rule.buyProductId);
      if (buyItem && buyItem.qty >= rule.buyQty) {
        const bundles = Math.floor(buyItem.qty / rule.buyQty);
        const freeUnits = bundles * rule.getQty;
        const discountRate = (rule.discountPercent ?? 100) / 100;
        const discountMinor = Math.round(buyItem.rateMinor * freeUnits * discountRate);

        if (discountMinor > 0) {
          totalPromoDiscount += discountMinor;
          applied.push({ ruleId: rule.id, name: rule.name, discountMinor });
        }
      }
    }

    // 2. Category % Discount
    if (rule.type === 'category_percent' && rule.categoryId && rule.percentOff) {
      // In a real environment, items have categoryId or lookup
      // We can apply to eligible items
      const discountMinor = Math.round(subTotalMinor * (rule.percentOff / 100));
      if (discountMinor > 0) {
        totalPromoDiscount += discountMinor;
        applied.push({ ruleId: rule.id, name: rule.name, discountMinor });
      }
    }

    // 3. Volume discount
    if (rule.type === 'volume_discount' && rule.minSubtotalMinor && rule.rewardDiscountMinor) {
      if (subTotalMinor >= rule.minSubtotalMinor) {
        totalPromoDiscount += rule.rewardDiscountMinor;
        applied.push({
          ruleId: rule.id,
          name: rule.name,
          discountMinor: rule.rewardDiscountMinor,
        });
      }
    }
  }

  return {
    promotionalDiscountMinor: totalPromoDiscount,
    appliedPromotions: applied,
  };
}

/** Built-in demo promotions */
export const DEFAULT_PROMOTIONS: PromotionRule[] = [
  {
    id: 'promo-1',
    name: 'Happy Hour 10% Off',
    type: 'time_based',
    isActive: false,
    percentOff: 10,
    startHour: 14,
    endHour: 17,
  },
  {
    id: 'promo-2',
    name: 'Spend 10,000 PKR get 500 PKR Off',
    type: 'volume_discount',
    isActive: true,
    minSubtotalMinor: toMinor(10000),
    rewardDiscountMinor: toMinor(500),
  },
];
