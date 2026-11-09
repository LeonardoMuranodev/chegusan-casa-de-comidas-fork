import type { ProductUnitsDto } from "../../../types/report";
import { truncateName } from "../../../utils/format";

export const UNITS_RANKING_LIMIT = 8;

/**
 * Normaliza las filas del reporte para Recharts. El nombre se trunca para que
 * entre en el eje Y, pero se conserva el original para el tooltip: truncar el
 * dato que se muestra en el tooltip sería pérdida de información en pantalla.
 *
 * Los productos desactivados se marcan con un sufijo en el eje. Siguen
 * teniendo ventas históricas, así que listarlos sin distintivo haría creer que
 * están a la venta.
 */
export function buildUnitsRankingRows(data?: ProductUnitsDto[]) {
  return (data ?? []).map((item) => ({
    name: `${truncateName(item.name, 18)}${item.isInactive ? " (desactivado)" : ""}`,
    fullName: item.name,
    unitsSold: item.unitsSold,
    revenue: item.revenue,
    isInactive: item.isInactive,
  }));
}
