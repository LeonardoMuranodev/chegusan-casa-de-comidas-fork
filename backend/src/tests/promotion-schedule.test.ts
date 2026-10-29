import { describe, expect, it } from 'vitest';
import { isPromotionLive } from '../services/promotion.service';

const promotion = (overrides: Partial<{
  isActive: boolean;
  validDays: number[];
  startTime: string;
  endTime: string;
}> = {}) => ({
  isActive: true,
  validDays: [3],
  startTime: '18:00',
  endTime: '20:00',
  ...overrides,
});

// Miércoles 21/10/2026, 18:30 (hora local).
const wednesdayAt1830 = new Date(2026, 9, 21, 18, 30);

describe('isPromotionLive', () => {
  it('devuelve true dentro del día y la franja horaria', () => {
    expect(isPromotionLive(promotion(), wednesdayAt1830)).toBe(true);
  });

  it('devuelve false si la promoción está inactiva', () => {
    expect(isPromotionLive(promotion({ isActive: false }), wednesdayAt1830)).toBe(false);
  });

  it('devuelve false si el día no está en validDays', () => {
    expect(isPromotionLive(promotion({ validDays: [4] }), wednesdayAt1830)).toBe(false);
  });

  it('devuelve false antes del horario de inicio', () => {
    expect(
      isPromotionLive(promotion(), new Date(2026, 9, 21, 17, 59)),
    ).toBe(false);
  });

  it('devuelve true justo en el horario de inicio', () => {
    expect(
      isPromotionLive(promotion(), new Date(2026, 9, 21, 18, 0)),
    ).toBe(true);
  });

  it('devuelve false justo en el horario de fin', () => {
    expect(
      isPromotionLive(promotion(), new Date(2026, 9, 21, 20, 0)),
    ).toBe(false);
  });

  it('devuelve false después del horario de fin', () => {
    expect(
      isPromotionLive(promotion(), new Date(2026, 9, 21, 21, 0)),
    ).toBe(false);
  });

  it('normaliza horarios con segundos devueltos por la base de datos', () => {
    expect(
      isPromotionLive(
        promotion({ startTime: '18:00:00', endTime: '20:00:00' }),
        wednesdayAt1830,
      ),
    ).toBe(true);
  });
});
