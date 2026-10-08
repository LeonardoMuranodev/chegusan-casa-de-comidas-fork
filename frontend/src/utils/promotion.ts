import { DAY_LABELS, PROMOTION_TYPE_LABELS, type PromotionType, type PublicPromotion } from "../types/promotion";

export const DRINK_CATEGORY_NAME = "Bebidas";

const DEFAULT_PERCENT: Partial<Record<PromotionType, number>> = {
  off_15: 15,
  combo: 20,
  happy_hour: 50,
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function effectivePercent(promo: PublicPromotion): number {
  return promo.discountPercent ?? DEFAULT_PERCENT[promo.type] ?? 0;
}

export interface LineDiscountInfo {
  amount: number;
  label: string | null;
  discountPercent: number;
}

export function lineDiscount(
  price: number,
  quantity: number,
  promotions: PublicPromotion[] | undefined,
  isDrink: boolean,
): LineDiscountInfo {
  let best: LineDiscountInfo = { amount: 0, label: null, discountPercent: 0 };
  for (const promo of promotions ?? []) {
    if (promo.type === "happy_hour" && !isDrink) continue;
    if (promo.type === "two_for_one") {
      const amount = Math.floor(quantity / 2) * price;
      if (amount > best.amount) {
        best = { amount, label: PROMOTION_TYPE_LABELS.two_for_one, discountPercent: 0 };
      }
    } else {
      const percent = effectivePercent(promo);
      const amount = (price * quantity * percent) / 100;
      if (amount > best.amount) {
        best = { amount, label: `${percent}% OFF`, discountPercent: percent };
      }
    }
  }
  return { ...best, amount: round2(best.amount) };
}

export function formatValidDays(days: number[]): string {
  if (!days.length) return "Sin días";
  return [...days]
    .sort((a, b) => a - b)
    .map((day) => DAY_LABELS[day])
    .join(" · ");
}

export function formatTimeRange(startTime: string, endTime: string): string {
  const fmt = (t: string) => (t ? t.slice(0, 5) : "--:--");
  return `${fmt(startTime)} a ${fmt(endTime)}`;
}