import { Op } from 'sequelize';

export type ReportPeriod = 'day' | 'week' | 'month';

// Sólo 'week' sin mes usa un rango rodante de días. 'day' es calendario desde
// hace M-08: "Día" significa el día de hoy (00:00 local -> ahora), igual que
// mes y semana, para que la UI no prometa algo distinto de lo que calcula.
const PERIOD_DAYS = { week: 7 } as const;

/** Inicio del día calendario en la zona horaria del proceso (00:00 local). */
export const startOfToday = (now: Date = new Date()): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate());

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

  // Día calendario: 00:00 local -> ahora. Antes era "ahora - 24 h", lo que
  // contradecía el label "el día de hoy" de la UI.
  if (period === 'day') {
    const end = new Date();
    return { start: startOfToday(end), end, days: 1 };
  }

  const days = PERIOD_DAYS.week;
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

  if (period === 'day') {
    return { [field]: { [Op.gte]: startOfToday() } };
  }

  const days = PERIOD_DAYS.week;
  return {
    [field]: {
      [Op.gte]: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
    },
  };
};
