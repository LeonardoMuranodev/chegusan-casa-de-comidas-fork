import { describe, it, expect } from 'vitest';
import {
  comboHints,
  lineDiscount,
  orderDiscount,
  twoForOneHint,
  type PromotionCartItem,
} from '../utils/promotion';
import type { PublicPromotion, PublicPromotionProduct } from '../types/promotion';

const promoProduct = (id: string, price: number): PublicPromotionProduct => ({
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

const cartItem = (
  id: string,
  price: number,
  quantity: number,
  promotions: PublicPromotion[] = [],
): PromotionCartItem => ({
  product: { id, price, promotions, category: null },
  quantity,
});

const happyHourDrink: PublicPromotion = {
  id: 'p1',
  name: 'Happy Hour Bebidas',
  type: 'happy_hour',
  description: null,
  discountPercent: 50,
  validDays: [1, 2, 3, 4, 5],
  startTime: '18:00',
  endTime: '20:00',
  imageUrl: null,
  isLive: true,
};

const twoForOne: PublicPromotion = {
  id: 'p2',
  name: '2x1',
  type: 'two_for_one',
  description: null,
  discountPercent: null,
  validDays: [1, 2, 3, 4, 5],
  startTime: '00:00',
  endTime: '23:59',
  imageUrl: null,
  isLive: true,
};

describe('lineDiscount', () => {
  it('aplica 50% en happy hour solo para bebidas', () => {
    expect(lineDiscount(1800, 2, [happyHourDrink], true)).toMatchObject({
      amount: 1800,
      label: '50% OFF',
    });
  });

  it('no aplica happy hour a productos que no son bebidas', () => {
    expect(lineDiscount(6800, 2, [happyHourDrink], false)).toMatchObject({
      amount: 0,
    });
  });

  it('aplica 2x1 como pago de la mitad de las unidades', () => {
    expect(lineDiscount(6800, 3, [twoForOne], false)).toMatchObject({
      amount: 6800,
    });
    expect(lineDiscount(6800, 2, [twoForOne], false).amount).toBe(6800);
    expect(lineDiscount(6800, 1, [twoForOne], false).amount).toBe(0);
  });

  it('devuelve 0 sin promociones', () => {
    expect(lineDiscount(1800, 2, undefined, true)).toMatchObject({ amount: 0 });
  });

  it('ignora las promos de tipo combo (se resuelven a nivel pedido)', () => {
    const comboPromo = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    expect(lineDiscount(1000, 1, [comboPromo], false).amount).toBe(0);
    // Junto a una promo real, sólo aplica la real (2x1 = una unidad gratis).
    expect(lineDiscount(1000, 2, [comboPromo, twoForOne], false).amount).toBe(1000);
  });
});

describe('twoForOneHint', () => {
  it('avisa que falta una unidad para desbloquear el 50% del 2x1', () => {
    expect(twoForOneHint(6800, 1, [twoForOne], false)).toEqual({
      missingUnits: 1,
      discountPercent: 50,
      extraDiscount: 6800,
    });
  });

  it('no avisa si ya hay dos unidades', () => {
    expect(twoForOneHint(6800, 2, [twoForOne], false)).toBeNull();
  });

  it('no avisa sin una promocion 2x1', () => {
    expect(twoForOneHint(1800, 1, [happyHourDrink], true)).toBeNull();
  });

  it('no avisa si otra promo ya ofrece un 50% o mas', () => {
    expect(twoForOneHint(1800, 1, [twoForOne, happyHourDrink], true)).toBeNull();
  });

  it('avisa si el 2x1 mejora el descuento actual', () => {
    const off15: PublicPromotion = {
      ...twoForOne,
      id: 'p3',
      name: '15% OFF',
      type: 'off_15',
      discountPercent: 15,
    };

    expect(twoForOneHint(1000, 1, [off15, twoForOne], false)).toMatchObject({
      missingUnits: 1,
      discountPercent: 50,
      extraDiscount: 850,
    });
  });
});

describe('orderDiscount', () => {
  it('no aplica el combo si falta un producto', () => {
    const promo = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    const result = orderDiscount([cartItem('burger', 1000, 1, [promo])]);
    expect(result.total).toBe(0);
    expect(result.combos).toHaveLength(0);
  });

  it('aplica el 20% sobre la suma del set completo', () => {
    const promo = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    const result = orderDiscount([
      cartItem('burger', 1000, 1, [promo]),
      cartItem('fries', 500, 1, [promo]),
    ]);
    expect(result.total).toBe(300);
    expect(result.combos[0]).toMatchObject({ sets: 1, amount: 300 });
  });

  it('multiplica por la cantidad de sets y usa el mínimo de unidades', () => {
    const promo = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    const twoSets = orderDiscount([
      cartItem('burger', 1000, 2, [promo]),
      cartItem('fries', 500, 2, [promo]),
    ]);
    expect(twoSets.total).toBe(600);
    expect(twoSets.combos[0].sets).toBe(2);

    const limited = orderDiscount([
      cartItem('burger', 1000, 3, [promo]),
      cartItem('fries', 500, 1, [promo]),
    ]);
    expect(limited.total).toBe(300);
    expect(limited.combos[0].sets).toBe(1);
  });

  it('no apila: si la promo de línea rinde más, ignora el combo', () => {
    const promo = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    const result = orderDiscount([
      cartItem('burger', 1000, 2, [promo, twoForOne]),
      cartItem('fries', 500, 2, [promo]),
    ]);
    expect(result.total).toBe(1000);
    expect(result.combos).toHaveLength(0);
  });

  it('resuelve combos superpuestos de forma greedy', () => {
    const comboAB = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    const comboAC = combo([promoProduct('burger', 1000), promoProduct('drink', 300)]);
    const result = orderDiscount([
      cartItem('burger', 1000, 1, [comboAB, comboAC]),
      cartItem('fries', 500, 1, [comboAB]),
      cartItem('drink', 300, 1, [comboAC]),
    ]);
    expect(result.total).toBe(300);
    expect(result.combos).toHaveLength(1);
    expect(result.combos[0].promotionId).toBe(comboAB.id);
  });
});

describe('comboHints', () => {
  it('lista los productos del combo que faltan en el carrito', () => {
    const promo = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    const hints = comboHints([cartItem('burger', 1000, 1, [promo])]);
    expect(hints).toHaveLength(1);
    expect(hints[0].missing.map((p) => p.id)).toEqual(['fries']);
    expect(hints[0].readySets).toBe(0);
  });

  it('no reporta faltantes cuando el combo está completo', () => {
    const promo = combo([promoProduct('burger', 1000), promoProduct('fries', 500)]);
    const hints = comboHints([
      cartItem('burger', 1000, 1, [promo]),
      cartItem('fries', 500, 1, [promo]),
    ]);
    expect(hints[0].missing).toHaveLength(0);
    expect(hints[0].readySets).toBe(1);
  });

  it('no sugiere combos si algun producto faltante esta sin stock o no disponible', () => {
    const outOfStockFries: PublicPromotionProduct = {
      ...promoProduct('fries', 500),
      stock: 0,
    };
    const promo = combo([promoProduct('burger', 1000), outOfStockFries]);
    const hints = comboHints([cartItem('burger', 1000, 1, [promo])]);
    expect(hints).toHaveLength(0);

    const unavailableDrink: PublicPromotionProduct = {
      ...promoProduct('drink', 300),
      isAvailable: false,
    };
    const promoDrink = combo([promoProduct('burger', 1000), unavailableDrink]);
    const hintsDrink = comboHints([cartItem('burger', 1000, 1, [promoDrink])]);
    expect(hintsDrink).toHaveLength(0);
  });
});
