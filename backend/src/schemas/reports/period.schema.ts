import { z } from 'zod';

/**
 * Fragmento de query compartido por todos los reportes con filtro temporal.
 * Los mismos valores que usa el gráfico de facturación (day/week/month).
 */
export const periodQueryFragment = {
  period: z.enum(['day', 'week', 'month']).optional(),
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'El mes debe tener formato YYYY-MM.')
    .optional(),
  week: z.coerce.number().int().min(1).max(5).optional(),
};

export type PeriodQuery = {
  period?: 'day' | 'week' | 'month';
  month?: string;
  week?: number;
  branchId?: string;
};
