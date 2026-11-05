import { Op } from 'sequelize';
import { Order, OrderPromotion, Promotion, sequelize } from '../../models';
import { getOrderStatusConfig } from '../orderStatus.service';
import { buildPeriodFilter, resolveMonthRange, type ReportPeriod } from '../../utils/reportPeriod';
import { buildPaginatedResponse } from '../../utils/pagination';
import type {
  PromotionSalesImpactQuery,
  PromotionsLeastUsedQuery,
  PromotionsMoreUsedQuery,
  PromotionsTopRevenueQuery,
} from '../../schemas/reports/promotions.schema';

export interface PromotionUsageRow {
  promotionId: string;
  name: string;
  type: string;
  ordersCount: number;
  unitsUsed: number;
}

export interface PromotionRevenueRow {
  promotionId: string;
  name: string;
  type: string;
  ordersCount: number;
  grossRevenue: number;
  discountTotal: number;
  netRevenue: number;
}

export interface PromotionSalesImpactResult {
  promotionId: string | null;
  promotionName: string | null;
  ordersCount: number;
  grossTotal: number;
  discountTotal: number;
  netTotal: number;
  impactPercent: number;
}

/** Filtro de "venta válida" construido con los estados no-venta del catálogo. */
const validSalesWhere = async (): Promise<{ currentStatus: unknown }> => ({
  currentStatus: { [Op.notIn]: (await getOrderStatusConfig()).nonSale },
});

/**
 * Vínculo real promoción <-> pedido: una fila de `order_promotions` es la
 * promoción que efectivamente se aplicó al calcular el descuento. No se infiere
 * por los productos del pedido: un producto puede pertenecer a una promo sin
 * que esa promo haya ganado el descuento.
 */
const usageInclude = (
  periodWhere: Record<string, unknown>,
  branchId: string | undefined,
  salesWhere: { currentStatus: unknown },
) => [
  {
    model: OrderPromotion,
    as: 'orderPromotions',
    attributes: [],
    required: true,
    include: [
      {
        model: Order,
        as: 'order',
        attributes: [],
        required: true,
        where: {
          ...salesWhere,
          ...periodWhere,
          ...(branchId ? { branchId } : {}),
        },
      },
    ],
  },
];

interface RawUsageRow {
  id: string;
  name: string;
  type: string;
  ordersCount: string | number | null;
  unitsUsed: string | number | null;
}

interface RawImpactRow {
  ordersCount: string | number | null;
  discountTotal: string | number | null;
}

interface RawRevenueRow {
  promotionId: string;
  name: string;
  type: string;
  ordersCount: string | number | null;
  discountTotal: string | number | null;
  netRevenue: string | number | null;
}

/**
 * Construye cláusula SQL para filtrar períodos en subconsultas literales.
 */
const buildPeriodSqlClause = (
  period?: ReportPeriod,
  month?: string,
  week?: number,
  field = 'o.creation_date',
): string => {
  if (!period) return '';
  if (period === 'month') {
    const range = resolveMonthRange(month);
    return `AND ${field} >= '${range.start.toISOString()}' AND ${field} < '${range.end.toISOString()}'`;
  }
  if (period === 'week' && month && /^\d{4}-\d{2}$/.test(month)) {
    const range = resolveMonthRange(month);
    if (week !== undefined && week >= 1 && week <= 5) {
      const start = new Date(range.start.getTime() + (week - 1) * 7 * 24 * 60 * 60 * 1000);
      const end = new Date(Math.min(start.getTime() + 7 * 24 * 60 * 60 * 1000, range.end.getTime()));
      return `AND ${field} >= '${start.toISOString()}' AND ${field} < '${end.toISOString()}'`;
    }
    return `AND ${field} >= '${range.start.toISOString()}' AND ${field} < '${range.end.toISOString()}'`;
  }
  const days = period === 'day' ? 1 : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  return `AND ${field} >= '${since}'`;
};

/**
 * Promociones más utilizadas: cantidad de pedidos válidos (no cancelados) a los
 * que se aplicó la promoción y unidades alcanzadas por ese descuento, dentro
 * del período y sucursal. Ordenado por cantidad de usos descendente.
 */
export const getMoreUsedPromotions = async (query: PromotionsMoreUsedQuery) => {
  const { page, limit, branchId } = query;
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};
  const include = usageInclude(periodWhere, branchId, await validSalesWhere());
  const promoWhere: Record<string, unknown> = {};
  if (branchId) {
    promoWhere[Op.or as unknown as string] = [{ branchId: null }, { branchId }];
  }

  const rows = (await Promotion.findAll({
    attributes: [
      'id',
      'name',
      'type',
      [
        sequelize.fn(
          'COUNT',
          sequelize.fn('DISTINCT', sequelize.col('orderPromotions.order_id')),
        ),
        'ordersCount',
      ],
      [sequelize.fn('SUM', sequelize.col('orderPromotions.units')), 'unitsUsed'],
    ],
    where: promoWhere,
    include,
    group: ['Promotion.id', 'Promotion.name', 'Promotion.type'],
    order: [
      ['ordersCount', 'DESC'],
      ['unitsUsed', 'DESC'],
      ['name', 'ASC'],
    ],
    limit,
    offset: (page - 1) * limit,
    subQuery: false,
    raw: true,
  })) as unknown as RawUsageRow[];

  const total = await Promotion.count({
    distinct: true,
    col: 'id',
    where: promoWhere,
    include,
  });

  const data: PromotionUsageRow[] = rows.map((row) => ({
    promotionId: row.id,
    name: row.name,
    type: row.type,
    ordersCount: Number(row.ordersCount ?? 0),
    unitsUsed: Number(row.unitsUsed ?? 0),
  }));

  return buildPaginatedResponse(data, page, limit, total);
};

/**
 * Promociones menos elegidas: cantidad de pedidos válidos en orden ascendente.
 * Incluye promociones activas con 0 usos en el período/sucursal seleccionada.
 */
export const getLeastUsedPromotions = async (query: PromotionsLeastUsedQuery) => {
  const { page, limit, branchId } = query;
  const promoWhere: Record<string, unknown> = { isActive: true };
  if (branchId) {
    promoWhere[Op.or as unknown as string] = [{ branchId: null }, { branchId }];
  }

  const { nonSale } = await getOrderStatusConfig();
  const nonSaleFilterSql = nonSale.length
    ? `AND o.current_status NOT IN (${nonSale.map((s) => sequelize.escape(s)).join(', ')})`
    : '';
  const branchFilterSql = branchId
    ? `AND o.branch_id = ${sequelize.escape(branchId)}`
    : '';
  const periodFilterSql = buildPeriodSqlClause(query.period, query.month, query.week, 'o.creation_date');

  const ordersCountSql = `(
    SELECT COALESCE(COUNT(DISTINCT op.order_id), 0)
    FROM order_promotions AS op
    INNER JOIN orders AS o ON o.id = op.order_id
    WHERE op.promotion_id = "Promotion"."id"
      ${nonSaleFilterSql}
      ${branchFilterSql}
      ${periodFilterSql}
  )`;

  const unitsUsedSql = `(
    SELECT COALESCE(SUM(op.units), 0)
    FROM order_promotions AS op
    INNER JOIN orders AS o ON o.id = op.order_id
    WHERE op.promotion_id = "Promotion"."id"
      ${nonSaleFilterSql}
      ${branchFilterSql}
      ${periodFilterSql}
  )`;

  const rows = (await Promotion.findAll({
    attributes: [
      'id',
      'name',
      'type',
      [sequelize.literal(ordersCountSql), 'ordersCount'],
      [sequelize.literal(unitsUsedSql), 'unitsUsed'],
    ],
    where: promoWhere,
    order: [
      [sequelize.literal('"ordersCount"'), 'ASC'],
      [sequelize.literal('"unitsUsed"'), 'ASC'],
      ['name', 'ASC'],
    ],
    limit,
    offset: (page - 1) * limit,
    raw: true,
  })) as unknown as RawUsageRow[];

  const total = await Promotion.count({
    where: promoWhere,
  });

  const data: PromotionUsageRow[] = rows.map((row) => ({
    promotionId: row.id,
    name: row.name,
    type: row.type,
    ordersCount: Number(row.ordersCount ?? 0),
    unitsUsed: Number(row.unitsUsed ?? 0),
  }));

  return buildPaginatedResponse(data, page, limit, total);
};

/**
 * Promociones de mayor ingreso: facturación bruta y neta generada por pedidos
 * con la promoción aplicada, junto con el total de descuento bonificado.
 * Ordenado por facturación bruta descendente.
 */
export const getTopRevenuePromotions = async (query: PromotionsTopRevenueQuery) => {
  const { page, limit, branchId } = query;
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};

  const orderWhere: Record<string, unknown> = {
    ...(await validSalesWhere()),
    ...periodWhere,
  };
  if (branchId) {
    orderWhere.branchId = branchId;
  }

  const rows = (await OrderPromotion.findAll({
    attributes: [
      ['promotion_id', 'promotionId'],
      ['promotion_name', 'name'],
      ['promotion_type', 'type'],
      [
        sequelize.fn(
          'COUNT',
          sequelize.fn('DISTINCT', sequelize.col('OrderPromotion.order_id')),
        ),
        'ordersCount',
      ],
      [
        sequelize.fn('SUM', sequelize.col('OrderPromotion.discount_amount')),
        'discountTotal',
      ],
      [
        sequelize.fn('SUM', sequelize.col('order.total')),
        'netRevenue',
      ],
    ],
    include: [
      {
        model: Order,
        as: 'order',
        attributes: [],
        required: true,
        where: orderWhere,
      },
    ],
    where: {
      promotionId: { [Op.ne]: null },
    },
    group: [
      'OrderPromotion.promotion_id',
      'OrderPromotion.promotion_name',
      'OrderPromotion.promotion_type',
    ],
    order: [
      [
        sequelize.literal(
          'SUM("order"."total") + SUM("OrderPromotion"."discount_amount")',
        ),
        'DESC',
      ],
      [
        sequelize.fn(
          'COUNT',
          sequelize.fn('DISTINCT', sequelize.col('OrderPromotion.order_id')),
        ),
        'DESC',
      ],
      ['promotion_name', 'ASC'],
    ],
    limit,
    offset: (page - 1) * limit,
    subQuery: false,
    raw: true,
  })) as unknown as RawRevenueRow[];

  const totalRows = (await OrderPromotion.findAll({
    attributes: ['promotionId'],
    include: [
      {
        model: Order,
        as: 'order',
        attributes: [],
        required: true,
        where: orderWhere,
      },
    ],
    where: {
      promotionId: { [Op.ne]: null },
    },
    group: ['OrderPromotion.promotion_id'],
    raw: true,
  })) as unknown as { promotionId: string }[];

  const total = totalRows.length;

  const data: PromotionRevenueRow[] = rows.map((row) => {
    const ordersCount = Number(row.ordersCount ?? 0);
    const discountTotal = Math.round(Number(row.discountTotal ?? 0));
    const netRevenue = Math.round(Number(row.netRevenue ?? 0));
    const grossRevenue = netRevenue + discountTotal;
    return {
      promotionId: row.promotionId,
      name: row.name,
      type: row.type,
      ordersCount,
      grossRevenue,
      discountTotal,
      netRevenue,
    };
  });

  return buildPaginatedResponse(data, page, limit, total);
};

/**
 * Impacto sobre las ventas de una promoción (opcional) o del agregado general.
 * Con branchId filtra los pedidos de la sucursal indicada.
 *
 * `orders.total` ya viene neto (total - discount), así que:
 *   neto = SUM(total de pedidos alcanzados),
 *   descuento = SUM(order_promotions.discount_amount),
 *   bruto = neto + descuento.
 */
export const getPromotionSalesImpact = async (
  query: PromotionSalesImpactQuery,
): Promise<PromotionSalesImpactResult> => {
  const { promotionId, branchId } = query;
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};
  const promotionWhere = promotionId ? { promotionId } : {};
  const usageWhere = {
    ...(await validSalesWhere()),
    ...periodWhere,
    ...(branchId ? { branchId } : {}),
  };

  const discountRow = (await OrderPromotion.findOne({
    attributes: [
      [
        sequelize.fn(
          'COUNT',
          sequelize.fn('DISTINCT', sequelize.col('OrderPromotion.order_id')),
        ),
        'ordersCount',
      ],
      [sequelize.fn('SUM', sequelize.col('OrderPromotion.discount_amount')), 'discountTotal'],
    ],
    include: [
      {
        model: Order,
        as: 'order',
        attributes: [],
        required: true,
        where: usageWhere,
      },
    ],
    where: promotionWhere,
    raw: true,
  })) as unknown as RawImpactRow | null;

  // Un pedido puede tener varias promociones aplicadas: se agrupa por pedido
  // para sumar `orders.total` una sola vez.
  const orders = (await Order.findAll({
    attributes: ['total'],
    include: [
      {
        model: OrderPromotion,
        as: 'appliedPromotions',
        attributes: [],
        required: true,
        where: promotionWhere,
      },
    ],
    where: usageWhere,
    group: ['Order.id', 'Order.total'],
    raw: true,
  })) as unknown as { total: string | number }[];

  const ordersCount = Number(discountRow?.ordersCount ?? 0);
  const netTotal = Math.round(
    orders.reduce((sum, order) => sum + Number(order.total ?? 0), 0),
  );
  const discountTotal = Math.round(Number(discountRow?.discountTotal ?? 0));
  const grossTotal = netTotal + discountTotal;
  const impactPercent =
    grossTotal > 0 ? Math.round((discountTotal / grossTotal) * 1000) / 10 : 0;

  let promotionName: string | null = null;
  if (promotionId) {
    const promotion = await Promotion.findByPk(promotionId, { attributes: ['id', 'name'] });
    promotionName = promotion?.name ?? null;
  }

  return {
    promotionId: promotionId ?? null,
    promotionName,
    ordersCount,
    grossTotal,
    discountTotal,
    netTotal,
    impactPercent,
  };
};
