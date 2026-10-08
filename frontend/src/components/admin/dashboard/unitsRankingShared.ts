import type { ProductUnitsDto } from "../../../types/report";

export const UNITS_RANKING_LIMIT = 8;

export function truncateName(name: string) {
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

/**
 * Normaliza las filas del reporte para Recharts. El nombre se trunca para que
 * entre en el eje Y, pero se conserva el original para el tooltip: truncar el
 * dato que se muestra en el tooltip sería pérdida de información en pantalla.
 *
 * Los productos con borrado lógico se marcan con un sufijo en el eje. Siguen
 * teniendo ventas históricas, así que listarlos sin distintivo haría creer que
 * están a la venta.
 */
export function buildUnitsRankingRows(data?: ProductUnitsDto[]) {
  return (data ?? []).map((item) => ({
    name: `${truncateName(item.name)}${item.isDeleted ? " (dado de baja)" : ""}`,
    fullName: item.name,
    unitsSold: item.unitsSold,
    revenue: item.revenue,
    isDeleted: item.isDeleted,
  }));
}
