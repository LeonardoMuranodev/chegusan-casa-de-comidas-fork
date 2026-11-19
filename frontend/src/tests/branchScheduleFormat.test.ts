import { describe, expect, it } from 'vitest';
import { formatSchedule, getBranchStatusBadge } from '../utils/format';
import { branchFormSchema } from '../schemas/adminSucursal.schemas';

describe('Frontend Branch Schedule Utilities', () => {
  describe('formatSchedule', () => {
    it('muestra Horario no disponible si no hay turnos', () => {
      expect(formatSchedule({ schedules: [] })).toBe('Horario no disponible');
      expect(formatSchedule({ schedules: null })).toBe('Horario no disponible');
    });

    it('formatea un único turno para hoy', () => {
      const today = new Date().getDay();
      const res = formatSchedule({
        schedules: [{ dayOfWeek: today, openingTime: '10:00:00', closingTime: '23:00:00' }],
      });
      expect(res).toBe('10:00 - 23:00');
    });

    it('formatea múltiples turnos cortados para hoy separados por /', () => {
      const today = new Date().getDay();
      const res = formatSchedule({
        schedules: [
          { dayOfWeek: today, openingTime: '09:00:00', closingTime: '13:00:00' },
          { dayOfWeek: today, openingTime: '14:00:00', closingTime: '20:00:00' },
        ],
      });
      expect(res).toBe('09:00 - 13:00 / 14:00 - 20:00');
    });
  });

  describe('getBranchStatusBadge', () => {
    it('retorna Inactiva si isActive es false', () => {
      const badge = getBranchStatusBadge({
        isActive: false,
        schedules: [{ dayOfWeek: 1, openingTime: '10:00', closingTime: '23:00' }],
      });
      expect(badge.label).toBe('Inactiva');
      expect(badge.isOpen).toBe(false);
    });

    it('retorna Cerrado si no hay horarios', () => {
      const badge = getBranchStatusBadge({ isActive: true, schedules: [] });
      expect(badge.label).toBe('Cerrado');
      expect(badge.isOpen).toBe(false);
    });
  });

  describe('branchFormSchema validation', () => {
    const validBase = {
      name: 'Sucursal Centro',
      street: 'Av Corrientes',
      number: '1234',
      city: 'CABA',
      postalCode: 'C1043AAZ',
      phone: '11-1234-5678',
      imageUrl: 'https://images.unsplash.com/photo-test',
      isActive: true,
    };

    it('acepta múltiples turnos válidos sin solaparse', () => {
      const res = branchFormSchema.safeParse({
        ...validBase,
        schedules: [
          { dayOfWeek: 1, openingTime: '09:00', closingTime: '13:00' },
          { dayOfWeek: 1, openingTime: '14:00', closingTime: '20:00' },
        ],
      });
      expect(res.success).toBe(true);
    });

    it('rechaza turnos solapados en el mismo día', () => {
      const res = branchFormSchema.safeParse({
        ...validBase,
        schedules: [
          { dayOfWeek: 1, openingTime: '09:00', closingTime: '13:00' },
          { dayOfWeek: 1, openingTime: '12:30', closingTime: '18:00' },
        ],
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toContain('se superponen');
      }
    });

    it('rechaza apertura posterior al cierre', () => {
      const res = branchFormSchema.safeParse({
        ...validBase,
        schedules: [{ dayOfWeek: 1, openingTime: '20:00', closingTime: '10:00' }],
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toContain('anterior al cierre');
      }
    });

    it('acepta un administrador regional por UUID o sin asignar', () => {
      const regionalAdminId = '22222222-2222-4222-8222-222222222222';
      const schedules = [{ dayOfWeek: 1, openingTime: '10:00', closingTime: '23:00' }];

      expect(
        branchFormSchema.safeParse({ ...validBase, regionalAdminId, schedules }).success,
      ).toBe(true);
      expect(
        branchFormSchema.safeParse({ ...validBase, regionalAdminId: null, schedules }).success,
      ).toBe(true);
      expect(branchFormSchema.safeParse({ ...validBase, schedules }).success).toBe(true);
    });

    it('rechaza un ID de administrador regional inválido', () => {
      const res = branchFormSchema.safeParse({
        ...validBase,
        regionalAdminId: 'no-es-un-uuid',
        schedules: [{ dayOfWeek: 1, openingTime: '10:00', closingTime: '23:00' }],
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toContain('administrador regional');
      }
    });
  });
});
