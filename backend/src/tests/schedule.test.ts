import { describe, expect, it } from 'vitest';
import {
  getBranchOpenStatus,
  isBranchOpenNow,
  validateSchedulesNoOverlap,
} from '../utils/schedule';

describe('Schedule Validation & Open Status', () => {
  describe('validateSchedulesNoOverlap', () => {
    it('acepta un turno único válido', () => {
      const res = validateSchedulesNoOverlap([
        { dayOfWeek: 1, openingTime: '10:00', closingTime: '23:00' },
      ]);
      expect(res.valid).toBe(true);
    });

    it('acepta múltiples turnos cortados sin solapamiento', () => {
      const res = validateSchedulesNoOverlap([
        { dayOfWeek: 1, openingTime: '09:00', closingTime: '13:00' },
        { dayOfWeek: 1, openingTime: '14:00', closingTime: '20:00' },
      ]);
      expect(res.valid).toBe(true);
    });

    it('rechaza si openingTime >= closingTime', () => {
      const res = validateSchedulesNoOverlap([
        { dayOfWeek: 1, openingTime: '15:00', closingTime: '10:00' },
      ]);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('anterior a la de cierre');
    });

    it('rechaza turnos que se superponen en el mismo día', () => {
      const res = validateSchedulesNoOverlap([
        { dayOfWeek: 2, openingTime: '09:00', closingTime: '13:00' },
        { dayOfWeek: 2, openingTime: '12:30', closingTime: '18:00' },
      ]);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('se superponen');
    });
  });

  describe('getBranchOpenStatus y isBranchOpenNow', () => {
    // Definimos turnos para los lunes (dayOfWeek = 1):
    // Turno 1: 09:00 a 13:00
    // Turno 2: 14:00 a 20:00
    const schedules = [
      { dayOfWeek: 1, openingTime: '09:00', closingTime: '13:00' },
      { dayOfWeek: 1, openingTime: '14:00', closingTime: '20:00' },
    ];

    it('retorna OPEN cuando la hora está dentro del primer turno', () => {
      // 2026-10-26 es Lunes. 11:00 AM hora Argentina (-03:00) => 14:00 UTC
      const monday11am = new Date('2026-10-26T14:00:00Z');
      const status = getBranchOpenStatus(schedules, monday11am);
      expect(status.isOpen).toBe(true);
      expect(status.status).toBe('OPEN');
      expect(isBranchOpenNow(schedules, monday11am)).toBe(true);
    });

    it('retorna BREAK (en descanso) con horario de reapertura cuando está en el receso', () => {
      // 2026-10-26 Lunes 13:30 hora Argentina => 16:30 UTC
      const mondayBreak = new Date('2026-10-26T16:30:00Z');
      const status = getBranchOpenStatus(schedules, mondayBreak);
      expect(status.isOpen).toBe(false);
      expect(status.status).toBe('BREAK');
      expect(status.nextOpeningTime).toBe('14:00');
      expect(isBranchOpenNow(schedules, mondayBreak)).toBe(false);
    });

    it('retorna OPEN cuando está dentro del segundo turno', () => {
      // 2026-10-26 Lunes 16:00 hora Argentina => 19:00 UTC
      const monday16hs = new Date('2026-10-26T19:00:00Z');
      const status = getBranchOpenStatus(schedules, monday16hs);
      expect(status.isOpen).toBe(true);
      expect(status.status).toBe('OPEN');
    });

    it('retorna CLOSED cuando terminaron todos los turnos del día', () => {
      // 2026-10-26 Lunes 21:00 hora Argentina => 2026-10-27T00:00:00Z
      const mondayNight = new Date('2026-10-27T00:00:00Z');
      const status = getBranchOpenStatus(schedules, mondayNight);
      expect(status.isOpen).toBe(false);
      expect(status.status).toBe('CLOSED');
      expect(isBranchOpenNow(schedules, mondayNight)).toBe(false);
    });

    it('retorna CLOSED en un día sin turnos configurados', () => {
      // 2026-10-25 es Domingo (dayOfWeek = 0).
      const sunday = new Date('2026-10-25T15:00:00Z');
      const status = getBranchOpenStatus(schedules, sunday);
      expect(status.isOpen).toBe(false);
      expect(status.status).toBe('CLOSED');
    });
  });
});
