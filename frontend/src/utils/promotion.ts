import { DAY_LABELS, PROMOTION_TYPE_LABELS, type PromotionType, type PublicPromotion, type PublicPromotionProduct } from "../types/promotion";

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
    // Los combos son a nivel pedido (requieren todos sus productos), nunca un
    // descuento por línea. Se resuelven en `orderDiscount`.
    if (promo.type === "combo") continue;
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

export interface TwoForOneHintInfo {
  missingUnits: number;
  discountPercent: number;
  /** Ahorro adicional que se sumaria al agregar la unidad faltante. */
  extraDiscount: number;
}

/**
 * Aviso para empujar el 2x1 cuando el cliente lleva una sola unidad. Solo se
 * muestra si agregar una unidad más realmente desbloquea un 50% de descuento
 * (y no si otra promo ya ofrece un porcentaje igual o mejor).
 */
export function twoForOneHint(
  price: number,
  quantity: number,
  promotions: PublicPromotion[] | undefined,
  isDrink: boolean,
): TwoForOneHintInfo | null {
  if (quantity !== 1) return null;
  if (!(promotions ?? []).some((promo) => promo.type === "two_for_one")) return null;

  const current = lineDiscount(price, quantity, promotions, isDrink);
  if (current.discountPercent >= 50) return null;

  const next = lineDiscount(price, quantity + 1, promotions, isDrink);
  const extraDiscount = round2(next.amount - current.amount);
  if (extraDiscount <= 0) return null;

  return {
    missingUnits: 1,
    discountPercent: 50,
    extraDiscount,
  };
}

export interface ComboDiscount {
  promotionId: string;
  name: string;
  /** Cantidad de combos completos aplicados. */
  sets: number;
  amount: number;
  /** Productos del combo (1 unidad de cada uno). */
  productIds: string[];
  discountPercent: number;
}

export interface OrderDiscount {
  total: number;
  /** Combos efectivamente aplicados (vacío si conviene sólo las promos de línea). */
  combos: ComboDiscount[];
}

/** Forma mínima que necesita el cálculo: sirve tanto para CartItem como para previews. */
export interface PromotionCartItem {
  product: {
    id: string;
    price: number;
    promotions?: PublicPromotion[];
    category?: { name: string } | null;
  };
  quantity: number;
}

/**
 * Descuento total de un pedido, espejo de `computeOrderDiscount` del backend.
 * Un combo sólo aplica si están TODOS sus productos en el carrito y nunca se
 * apila con las promociones individuales. Se evalúan dos estrategias y se elige
 * la mejor para el cliente: (A) sólo promos de línea; (B) combos (greedy por
 * mejor descuento por set) + promos de línea sobre las unidades sobrantes.
 */
export function orderDiscount(items: PromotionCartItem[]): OrderDiscount {
  const quantityByProduct = new Map<string, number>();
  const priceByProduct = new Map<string, number>();
  const drinkIds = new Set<string>();
  for (const item of items) {
    const id = item.product.id;
    quantityByProduct.set(id, (quantityByProduct.get(id) ?? 0) + item.quantity);
    priceByProduct.set(id, item.product.price);
    if (item.product.category?.name === DRINK_CATEGORY_NAME) drinkIds.add(id);
  }

  const linePromosByProduct = new Map<string, PublicPromotion[]>();
  const comboPromos = new Map<string, PublicPromotion>();
  for (const item of items) {
    const id = item.product.id;
    const line = linePromosByProduct.get(id) ?? [];
    for (const promo of item.product.promotions ?? []) {
      if (promo.type === "combo") {
        if ((promo.products?.length ?? 0) >= 2) comboPromos.set(promo.id, promo);
      } else if (!line.some((existing) => existing.id === promo.id)) {
        line.push(promo);
      }
    }
    linePromosByProduct.set(id, line);
  }

  const lineTotalFor = (remaining: Map<string, number>): number => {
    let total = 0;
    for (const [productId, quantity] of remaining) {
      if (quantity <= 0) continue;
      total += lineDiscount(
        priceByProduct.get(productId) ?? 0,
        quantity,
        linePromosByProduct.get(productId),
        drinkIds.has(productId),
      ).amount;
    }
    return total;
  };

  const lineOnlyTotal = lineTotalFor(quantityByProduct);

  const candidates = [...comboPromos.values()]
    .map((promo) => {
      const productIds = [...new Set((promo.products ?? []).map((p) => p.id))];
      const perSetPrice = productIds.reduce((sum, id) => sum + (priceByProduct.get(id) ?? 0), 0);
      const discountPercent = effectivePercent(promo);
      return {
        promo,
        productIds,
        discountPercent,
        perSetDiscount: round2((perSetPrice * discountPercent) / 100),
      };
    })
    .filter((candidate) => candidate.productIds.length >= 2 && candidate.perSetDiscount > 0)
    .sort(
      (a, b) =>
        b.perSetDiscount - a.perSetDiscount || a.promo.name.localeCompare(b.promo.name),
    );

  const remaining = new Map(quantityByProduct);
  const combos: ComboDiscount[] = [];
  for (const candidate of candidates) {
    const sets = Math.min(...candidate.productIds.map((id) => remaining.get(id) ?? 0));
    if (sets <= 0) continue;
    for (const id of candidate.productIds) {
      remaining.set(id, (remaining.get(id) ?? 0) - sets);
    }
    combos.push({
      promotionId: candidate.promo.id,
      name: candidate.promo.name,
      sets,
      amount: round2(sets * candidate.perSetDiscount),
      productIds: candidate.productIds,
      discountPercent: candidate.discountPercent,
    });
  }

  const withCombosTotal = round2(
    combos.reduce((sum, combo) => sum + combo.amount, 0) + lineTotalFor(remaining),
  );

  return withCombosTotal >= round2(lineOnlyTotal)
    ? { total: withCombosTotal, combos }
    : { total: round2(lineOnlyTotal), combos: [] };
}

export interface ComboHint {
  promotionId: string;
  name: string;
  discountPercent: number;
  /** Promo completa, para reutilizarla al agregar los productos faltantes. */
  promotion: PublicPromotion;
  /** Productos del combo que todavía no están en el carrito. */
  missing: PublicPromotionProduct[];
  /** Sets completos que se pueden aplicar con lo que hay en el carrito. */
  readySets: number;
}

/**
 * Combos que tocan el carrito (al menos un producto de la promo está cargado) y
 * a los que les falta algún producto, para avisar "te falta X para el combo".
 */
export function comboHints(items: PromotionCartItem[]): ComboHint[] {
  const quantityByProduct = new Map<string, number>();
  for (const item of items) {
    quantityByProduct.set(
      item.product.id,
      (quantityByProduct.get(item.product.id) ?? 0) + item.quantity,
    );
  }

  const comboPromos = new Map<string, PublicPromotion>();
  for (const item of items) {
    for (const promo of item.product.promotions ?? []) {
      if (promo.type === "combo" && (promo.products?.length ?? 0) >= 2) {
        comboPromos.set(promo.id, promo);
      }
    }
  }

  const hints: ComboHint[] = [];
  for (const promo of comboPromos.values()) {
    const products = promo.products ?? [];
    const missing = products.filter((product) => (quantityByProduct.get(product.id) ?? 0) === 0);
    // Decisión 4: No sugerir completar el combo si algún producto faltante está agotado globalmente
    const missingHasOutOfStock = missing.some(
      (product) => product.isAvailable === false || (product.stock !== undefined && product.stock < 1),
    );
    if (missingHasOutOfStock) continue;

    hints.push({
      promotionId: promo.id,
      name: promo.name,
      discountPercent: effectivePercent(promo),
      promotion: promo,
      missing,
      readySets: Math.min(...products.map((product) => quantityByProduct.get(product.id) ?? 0)),
    });
  }
  return hints;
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