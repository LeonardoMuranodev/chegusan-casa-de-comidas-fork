import { describe, it, expect } from 'vitest';
import {
  computeOrderDiscount,
  type PublicPromotion,
  type PublicPromotionProduct,
} from '../services/promotion.service';
import type { PromotionType } from '../schemas/promotion.schema';

const product = (id: string, price: number): PublicPromotionProduct => ({
  id,
  name: id,
  price,
  imageUrl: null,
  isAvailable: true,
  stock: 10,
  hasOptions: false,
});

const combo = (products: PublicPromotionProduct[], percent = 20): PublicPromotion => ({
  id: `combo-${products.map((p) => p.id).join('-')}`,
  name: `Combo ${products.map((p) => p.id).join(' + ')}`,
  type: 'combo',
  description: null,
  discountPercent: percent,
  validDays: [0, 1, 2, 3, 4, 5, 6],
  startTime: '00:00',
  endTime: '23:59',
  imageUrl: null,
  isLive: true,
  products,
});

const line = (type: PromotionType, discountPercent: number | null = null): PublicPromotion => ({
  id: `line-${type}`,
  name: type,
  type,
  description: null,
  discountPercent,
  validDays: [0, 1, 2, 3, 4, 5, 6],
  startTime: '00:00',
  endTime: '23:59',
  imageUrl: null,
  isLive: true,
});

/** Construye el promotionsMap como lo hace buildProductPromotionsMap: cada producto
 * del combo apunta a la promo combo, y cada producto con promo individual a la suya. */
const buildMap = (
  entries: { productId: string; promotions: PublicPromotion[] }[],
): Map<string, PublicPromotion[]> => new Map(entries.map((e) => [e.productId, e.promotions]));

const PRICES = new Map([
  ['burger', 1000],
  ['fries', 500],
  ['drink', 300],
]);
const NO_DRINKS = new Set<string>();

describe('computeOrderDiscount', () => {
  it('no aplica descuento si falta un producto del combo', () => {
    const comboAB = combo([product('burger', 1000), product('fries', 500)]);
    const map = buildMap([
      { productId: 'burger', promotions: [comboAB] },
      { productId: 'fries', promotions: [comboAB] },
    ]);

    const result = computeOrderDiscount(
      [{ productId: 'burger', quantity: 1 }],
      PRICES,
      map,
      NO_DRINKS,
    );

    expect(result.total).toBe(0);
    expect(result.combos).toHaveLength(0);
  });

  it('aplica 20% sobre la suma del set cuando están todos los productos', () => {
    const comboAB = combo([product('burger', 1000), product('fries', 500)]);
    const map = buildMap([
      { productId: 'burger', promotions: [comboAB] },
      { productId: 'fries', promotions: [comboAB] },
    ]);

    const result = computeOrderDiscount(
      [
        { productId: 'burger', quantity: 1 },
        { productId: 'fries', quantity: 1 },
      ],
      PRICES,
      map,
      NO_DRINKS,
    );

    // (1000 + 500) * 20% = 300
    expect(result.total).toBe(300);
    expect(result.combos).toHaveLength(1);
    expect(result.combos[0]).toMatchObject({ sets: 1, amount: 300 });
  });

  it('multiplica el descuento por la cantidad de sets completos', () => {
    const comboAB = combo([product('burger', 1000), product('fries', 500)]);
    const map = buildMap([
      { productId: 'burger', promotions: [comboAB] },
      { productId: 'fries', promotions: [comboAB] },
    ]);

    const result = computeOrderDiscount(
      [
        { productId: 'burger', quantity: 2 },
        { productId: 'fries', quantity: 2 },
      ],
      PRICES,
      map,
      NO_DRINKS,
    );

    // 2 sets * 300 = 600
    expect(result.total).toBe(600);
    expect(result.combos[0]).toMatchObject({ sets: 2, amount: 600 });
  });

  it('usa el mínimo entre cantidades para contar sets completos', () => {
    const comboAB = combo([product('burger', 1000), product('fries', 500)]);
    const map = buildMap([
      { productId: 'burger', promotions: [comboAB] },
      { productId: 'fries', promotions: [comboAB] },
    ]);

    const result = computeOrderDiscount(
      [
        { productId: 'burger', quantity: 3 },
        { productId: 'fries', quantity: 1 },
      ],
      PRICES,
      map,
      NO_DRINKS,
    );

    expect(result.total).toBe(300);
    expect(result.combos[0].sets).toBe(1);
  });

  it('no apila: si la promo de línea rinde más, no aplica el combo', () => {
    const comboAB = combo([product('burger', 1000), product('fries', 500)]);
    const twoForOne = line('two_for_one');
    const map = buildMap([
      { productId: 'burger', promotions: [comboAB, twoForOne] },
      { productId: 'fries', promotions: [comboAB] },
    ]);

    const result = computeOrderDiscount(
      [
        { productId: 'burger', quantity: 2 },
        { productId: 'fries', quantity: 2 },
      ],
      PRICES,
      map,
      NO_DRINKS,
    );

    // Combo: 2 sets * 300 = 600. 2x1 burger: floor(2/2)*1000 = 1000. Gana el 2x1.
    expect(result.total).toBe(1000);
    expect(result.combos).toHaveLength(0);
  });

  it('resuelve combos superpuestos de forma greedy (mejor descuento por set)', () => {
    const comboAB = combo([product('burger', 1000), product('fries', 500)]); // 300/set
    const comboAC = combo([product('burger', 1000), product('drink', 300)]); // 260/set
    const map = buildMap([
      { productId: 'burger', promotions: [comboAB, comboAC] },
      { productId: 'fries', promotions: [comboAB] },
      { productId: 'drink', promotions: [comboAC] },
    ]);

    const result = computeOrderDiscount(
      [
        { productId: 'burger', quantity: 1 },
        { productId: 'fries', quantity: 1 },
        { productId: 'drink', quantity: 1 },
      ],
      PRICES,
      map,
      NO_DRINKS,
    );

    // El más rentable (AB, 300) consume burger+fries; queda drink sin combo.
    expect(result.total).toBe(300);
    expect(result.combos).toHaveLength(1);
    expect(result.combos[0].promotionId).toBe(comboAB.id);
  });

  it('ignora combos con menos de 2 productos', () => {
    const invalid = combo([product('burger', 1000)]);
    const map = buildMap([{ productId: 'burger', promotions: [invalid] }]);

    const result = computeOrderDiscount(
      [{ productId: 'burger', quantity: 1 }],
      PRICES,
      map,
      NO_DRINKS,
    );

    expect(result.total).toBe(0);
    expect(result.combos).toHaveLength(0);
  });

  it('sin promos devuelve 0', () => {
    const result = computeOrderDiscount(
      [{ productId: 'burger', quantity: 2 }],
      PRICES,
      new Map(),
      NO_DRINKS,
    );
    expect(result.total).toBe(0);
  });
});
