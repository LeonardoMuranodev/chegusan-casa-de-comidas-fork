import type {
  OrdersByDayDto,
  OrdersByStatusDto,
} from "../../../../services/reports/orders";
import { truncateName } from "../../../../utils/format";

const pad2 = (value: number): string => String(value).padStart(2, "0");

/**
 * Parsea una clave YYYY-MM-DD como fecha local. `new Date("YYYY-MM-DD")` la
 * interpreta como UTC y en Argentina mostraría el día anterior.
 */
function parseDayKey(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDayLabel(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
}

function formatFullDate(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export interface OrdersByDayChartRow {
  label: string;
  fullDate: string;
  orders: number;
}

/** Normaliza la serie diaria para el gráfico (etiqueta corta + fecha completa). */
export function buildOrdersByDayRows(
  data?: OrdersByDayDto[],
): OrdersByDayChartRow[] {
  return (data ?? []).map((row) => {
    const date = parseDayKey(row.date);
    return {
      label: formatDayLabel(date),
      fullDate: formatFullDate(date),
      orders: row.ordersCount,
    };
  });
}

export interface OrdersByStatusChartRow {
  name: string;
  fullName: string;
  count: number;
  percentage: number;
}

/** Normaliza los estados para el gráfico, conservando el nombre completo en el tooltip. */
export function buildOrdersByStatusRows(
  data?: OrdersByStatusDto[],
): OrdersByStatusChartRow[] {
  return (data ?? []).map((row) => ({
    name: truncateName(row.status, 20),
    fullName: row.status,
    count: row.count,
    percentage: row.percentage,
  }));
}
