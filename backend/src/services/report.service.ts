import { Op } from 'sequelize';
import { Order, OrderDetail, Product, sequelize } from '../models';
import { NON_SALE_ORDER_STATUSES } from '../schemas/order.schema';
import { ReportQuery } from '../schemas/report.schema';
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
  isDeleted: boolean;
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
  deletedAt: Date | string | null;
}

const UNITS_SOLD_EXPR = sequelize.fn(
  'COALESCE',
  sequelize.fn('SUM', sequelize.col('order_details.quantity')),
  0,
);

const REVENUE_EXPR = sequelize.fn(
  'COALESCE',
  sequelize.fn(
    'SUM',
    sequelize.literal('order_details.quantity * order_details.unit_price'),
  ),
  0,
);

/**
 * El filtro de estado va en la cláusula ON del LEFT JOIN a orders, no en un
 * WHERE. Sequelize mete el `where` de un include con `required: false` en el
 * ON, que es justo lo que hace falta: si fuera un WHERE, los productos sin
 * ventas (y los que sólo tuvieron pedidos cancelados) quedarían afuera en
 * lugar de aparecer con 0 unidades.
 *
 * `paranoid: false` en Product incluye los productos con borrado lógico: un
 * producto dado de baja sigue teniendo ventas históricas y reportar 0 para él
 * sería información falsa. Se exponen con `deletedAt` para que la interfaz los
 * marque como eliminados.
 */
const orderDetailsInclude = () => [
  {
    model: OrderDetail,
    as: 'orderDetails',
    required: false,
    attributes: [],
    include: [
      {
        model: Order,
        as: 'order',
        required: false,
        attributes: [],
        where: { currentStatus: { [Op.notIn]: NON_SALE_ORDER_STATUSES } },
      },
    ],
  },
];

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

  const rows = (await Product.findAll({
    paranoid: false,
    attributes: [
      'id',
      'name',
      'deletedAt',
      [UNITS_SOLD_EXPR, 'unitsSold'],
      [REVENUE_EXPR, 'revenue'],
    ] as never,
    include: orderDetailsInclude() as never,
    group: ['Product.id', 'Product.name', 'Product.deletedAt'],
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
    include: orderDetailsInclude() as never,
  });

  const data: ProductUnitsRow[] = rows.map((row) => ({
    productId: row.id,
    name: row.name,
    unitsSold: Number(row.unitsSold ?? 0),
    revenue: Math.round(Number(row.revenue ?? 0)),
    isDeleted: Boolean(row.deletedAt),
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