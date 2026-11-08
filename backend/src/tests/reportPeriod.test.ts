import { describe, it, expect, afterEach, vi } from 'vitest';
import { Op } from 'sequelize';
import {
  resolveReportRange,
  buildPeriodFilter,
  startOfToday,
} from '../utils/reportPeriod';

describe('utils/reportPeriod', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe("período 'day' (día calendario)", () => {
    it('arranca a las 00:00 local y termina ahora', () => {
      vi.useFakeTimers();
      const now = new Date(2026, 10, 7, 13, 0, 0, 0);
      vi.setSystemTime(now);

      const range = resolveReportRange('day');

      expect(range).toBeDefined();
      expect(range!.start.getTime()).toBe(
        new Date(2026, 10, 7, 0, 0, 0, 0).getTime(),
      );
      expect(range!.end.getTime()).toBe(now.getTime());
      expect(range!.days).toBe(1);
    });

    it('excluye un pedido de las 23:30 del día anterior', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 10, 7, 10, 0, 0, 0));

      const { start } = resolveReportRange('day')!;
      const yesterdayNight = new Date(2026, 10, 6, 23, 30, 0, 0);

      expect(yesterdayNight.getTime()).toBeLessThan(start.getTime());
    });

    it('incluye un pedido de las 00:05 de hoy', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 10, 7, 10, 0, 0, 0));

      const { start } = resolveReportRange('day')!;
      const todayEarly = new Date(2026, 10, 7, 0, 5, 0, 0);

      expect(todayEarly.getTime()).toBeGreaterThanOrEqual(start.getTime());
    });

    it('buildPeriodFilter usa el mismo inicio de día', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 10, 7, 10, 0, 0, 0));

      const filter = buildPeriodFilter('day') as {
        creationDate: Record<symbol, Date>;
      };

      expect(filter.creationDate[Op.gte].getTime()).toBe(
        new Date(2026, 10, 7, 0, 0, 0, 0).getTime(),
      );
    });
  });

  describe('mes y semana (semántica calendario sin cambios)', () => {
    it('resuelve el mes calendario completo', () => {
      const range = resolveReportRange('month', '2026-10')!;

      expect(range.start.getTime()).toBe(new Date(2026, 9, 1).getTime());
      expect(range.end.getTime()).toBe(new Date(2026, 10, 1).getTime());
    });

    it('resuelve la semana 2 del mes', () => {
      const range = resolveReportRange('week', '2026-10', 2)!;

      expect(range.start.getTime()).toBe(new Date(2026, 9, 8).getTime());
      expect(range.end.getTime()).toBe(new Date(2026, 9, 15).getTime());
    });

    it('sin mes, week sigue siendo un rango rodante de 7 días', () => {
      vi.useFakeTimers();
      const now = new Date(2026, 10, 7, 10, 0, 0, 0);
      vi.setSystemTime(now);

      const range = resolveReportRange('week')!;

      expect(range.end.getTime()).toBe(now.getTime());
      expect(range.start.getTime()).toBe(
        now.getTime() - 7 * 24 * 60 * 60 * 1000,
      );
      expect(range.days).toBe(7);
    });
  });

  it('startOfToday devuelve la medianoche local', () => {
    expect(
      startOfToday(new Date(2026, 10, 7, 23, 59, 59)).getTime(),
    ).toBe(new Date(2026, 10, 7, 0, 0, 0, 0).getTime());
  });
});
