import { describe, it, expect } from 'vitest';
import { lineDiscount } from '../utils/promotion';
import type { PublicPromotion } from '../types/promotion';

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
});