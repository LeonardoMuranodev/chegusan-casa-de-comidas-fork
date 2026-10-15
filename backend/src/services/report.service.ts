import { Product, sequelize } from '../models';
import { ReportQuery } from '../schemas/report.schema';
import { getOrderStatusConfig } from './orderStatus.service';
import { buildPaginatedResponse } from '../utils/pagination';

/**
 * Reportes de productos ordenados por UNIDADES vendidas.
 *
 * No confundir con `getTopProducts` en order.service.ts, que ordena por
 * facturación (SUM(quantity * unit_price)). Acá el criterio de orden es
 * SUM(quantity): un producto caro con una unidad queda por debajo de uno
 * barato con cincuenta. Los dos reportes usan la misma regla de venta válida
 * (`NON_SALE_ORDER_STATUSES`), así que sus totales son comparables.
 */

export interface ProductUnitsRow {
  productId: string;
  name: string;
  unitsSold: number;
  revenue: number;
  isInactive: boolean;
}

/**
 * Forma de las filas con `raw: true`. Los agregados numéricos llegan como
 * string porque SUM() sobre INTEGER/DECIMAL devuelve numeric en Postgres.
 * `id` conserva el nombre de la columna porque en `attributes` no se renombra.
 */
interface RawUnitsRow {
  id: string;
  name: string;
  unitsSold: string | number | null;
  revenue: string | number | null;
  isAvailable: boolean;
}

/**
 * Filtro SQL de "venta válida": se construye en runtime con los estados que el
 * catálogo configurado marca como no-venta (históricamente `['Cancelado']`).
 */
const validSalesFilter = (nonSale: string[]): string =>
  nonSale.length
    ? `NOT IN (${nonSale.map((s) => `'${s.replace(/'/g, "''")}'`).join(', ')})`
    : 'IS NOT NULL';

// SUM por producto de los detalles de pedidos VÁLIDOS (no cancelados).
// Se usa una subconsulta correlacionada en vez de un LEFT JOIN a order_details/orders:
// en un LEFT JOIN, un filtro de estado puesto en el ON no descarta las filas del
// lado izquierdo, así que los detalles de pedidos cancelados seguían sumando. La
// subconsulta además les devuelve 0 a los productos sin ventas (o con ventas
// solamente canceladas), que es el comportamiento esperado del ranking.
const unitsSoldExpr = (filter: string) =>
  sequelize.literal(`(
  SELECT COALESCE(SUM(valid_detail.quantity), 0)
  FROM order_details AS valid_detail
  INNER JOIN orders AS valid_order ON valid_order.id = valid_detail.order_id
  WHERE valid_detail.product_id = "Product"."id"
    AND valid_order.current_status ${filter}
)`);

const revenueExpr = (filter: string) =>
  sequelize.literal(`(
  SELECT COALESCE(SUM(valid_detail.quantity * valid_detail.unit_price), 0)
  FROM order_details AS valid_detail
  INNER JOIN orders AS valid_order ON valid_order.id = valid_detail.order_id
  WHERE valid_detail.product_id = "Product"."id"
    AND valid_order.current_status ${filter}
)`);

const ORDER_DIRECTION = {
  bestSelling: 'DESC',
  leastSelling: 'ASC',
} as const;

type RankingVariant = keyof typeof ORDER_DIRECTION;

const buildUnitsRanking = async (
  query: ReportQuery,
  variant: RankingVariant,
) => {
  const { page, limit } = query;
  const orderDirection = ORDER_DIRECTION[variant];
  const filter = validSalesFilter((await getOrderStatusConfig()).nonSale);

  const rows = (await Product.findAll({
    paranoid: false,
    attributes: [
      'id',
      'name',
      'isAvailable',
      [unitsSoldExpr(filter), 'unitsSold'],
      [revenueExpr(filter), 'revenue'],
    ] as never,
    group: ['Product.id', 'Product.name', 'Product.is_available'],
    // El desempate por nombre hace la paginación estable: sin él, dos filas
    // con la misma cantidad pueden repetirse o perderse entre páginas.
    order: [
      ['unitsSold', orderDirection],
      ['name', 'ASC'],
    ],
    limit,
    offset: (page - 1) * limit,
    subQuery: false,
    raw: true,
  })) as unknown as RawUnitsRow[];

  const total = await Product.count({
    paranoid: false,
    distinct: true,
    col: 'id',
  });

  const data: ProductUnitsRow[] = rows.map((row) => ({
    productId: row.id,
    name: row.name,
    unitsSold: Number(row.unitsSold ?? 0),
    revenue: Math.round(Number(row.revenue ?? 0)),
    isInactive: !row.isAvailable,
  }));

  return buildPaginatedResponse(data, page, limit, total);
};

/** Productos más vendidos: de mayor a menor unidades vendidas. */
export const getBestSellingProducts = (query: ReportQuery) =>
  buildUnitsRanking(query, 'bestSelling');

/**
 * Productos menos vendidos: de menor a mayor unidades vendidas. Los que nunca
 * se vendieron aparecen primero con 0.
 */
export const getLeastSellingProducts = (query: ReportQuery) =>
  buildUnitsRanking(query, 'leastSelling');