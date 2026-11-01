import { Op } from 'sequelize';

export type ReportPeriod = 'day' | 'week' | 'month';

const PERIOD_DAYS: Record<Extract<ReportPeriod, 'day' | 'week'>, number> = {
  day: 1,
  week: 7,
};

/**
 * Resuelve el rango [start, end) de un mes en formato YYYY-MM.
 * Si el mes es inválido o ausente, usa el mes actual.
 */
export const resolveMonthRange = (month?: string): { start: Date; end: Date } => {
  const match = /^(\d{4})-(\d{2})$/.exec(month ?? '');
  const monthIndex = match ? Number(match[2]) - 1 : -1;
  if (match && monthIndex >= 0 && monthIndex <= 11) {
    return {
      start: new Date(Number(match[1]), monthIndex, 1),
      end: new Date(Number(match[1]), monthIndex + 1, 1),
    };
  }
  const now = new Date();
  return {
    start: new Date(now.getFullYear(), now.getMonth(), 1),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
  };
};

export interface ReportDateRange {
  start: Date;
  end: Date;
  days: number;
}

/**
 * Resuelve el rango de fechas de un período. Se usa en reportes que necesitan
 * el rango explícito (por ejemplo, para calcular frecuencia o SQL agregado),
 * no sólo el filtro de Sequelize.
 */
export const resolveReportRange = (
  period?: ReportPeriod,
  month?: string,
  week?: number,
): ReportDateRange | undefined => {
  if (!period) return undefined;

  if (period === 'month') {
    const range = resolveMonthRange(month);
    return {
      ...range,
      days: (range.end.getTime() - range.start.getTime()) / (24 * 60 * 60 * 1000),
    };
  }

  if (period === 'week' && month && /^\d{4}-\d{2}$/.test(month)) {
    const range = resolveMonthRange(month);
    if (week !== undefined && week >= 1 && week <= 5) {
      const start = new Date(range.start.getTime() + (week - 1) * 7 * 24 * 60 * 60 * 1000);
      const end = new Date(Math.min(start.getTime() + 7 * 24 * 60 * 60 * 1000, range.end.getTime()));
      return {
        start,
        end,
        days: (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000),
      };
    }
    return {
      ...range,
      days: (range.end.getTime() - range.start.getTime()) / (24 * 60 * 60 * 1000),
    };
  }

  const days = PERIOD_DAYS[period];
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  return { start, end, days };
};

/**
 * Construye el filtro de período sobre el campo indicado (por defecto
 * creationDate, que es el que usan los reportes de ventas).
 * Devuelve undefined cuando no se pide período, para poder hacer spread.
 */
export const buildPeriodFilter = (
  period?: ReportPeriod,
  month?: string,
  week?: number,
  field = 'creationDate',
): Record<string, unknown> | undefined => {
  if (!period) return undefined;

  if (period === 'month') {
    const range = resolveMonthRange(month);
    return { [field]: { [Op.gte]: range.start, [Op.lt]: range.end } };
  }

  if (period === 'week' && month && /^\d{4}-\d{2}$/.test(month)) {
    const range = resolveMonthRange(month);
    if (week !== undefined && week >= 1 && week <= 5) {
      const start = new Date(range.start.getTime() + (week - 1) * 7 * 24 * 60 * 60 * 1000);
      const end = new Date(Math.min(start.getTime() + 7 * 24 * 60 * 60 * 1000, range.end.getTime()));
      return { [field]: { [Op.gte]: start, [Op.lt]: end } };
    }
    return { [field]: { [Op.gte]: range.start, [Op.lt]: range.end } };
  }

  const days = PERIOD_DAYS[period];
  return {
    [field]: {
      [Op.gte]: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
    },
  };
};
