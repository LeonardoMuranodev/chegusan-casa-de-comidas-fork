import { Op } from 'sequelize';
import { Order, OrderPromotion, Promotion, sequelize } from '../../models';
import { NON_SALE_ORDER_STATUSES } from '../../schemas/order.schema';
import { buildPeriodFilter } from '../../utils/reportPeriod';
import { buildPaginatedResponse } from '../../utils/pagination';
import type {
  PromotionSalesImpactQuery,
  PromotionsMoreUsedQuery,
} from '../../schemas/reports/promotions.schema';

export interface PromotionUsageRow {
  promotionId: string;
  name: string;
  type: string;
  ordersCount: number;
  unitsUsed: number;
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

const VALID_SALES_WHERE = {
  currentStatus: { [Op.notIn]: NON_SALE_ORDER_STATUSES },
};

/**
 * Vínculo real promoción <-> pedido: una fila de `order_promotions` es la
 * promoción que efectivamente se aplicó al calcular el descuento. No se infiere
 * por los productos del pedido: un producto puede pertenecer a una promo sin
 * que esa promo haya ganado el descuento.
 */
const usageInclude = (periodWhere: Record<string, unknown>) => [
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
        where: { ...VALID_SALES_WHERE, ...periodWhere },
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

/**
 * Promociones más utilizadas: cantidad de pedidos válidos (no cancelados) a los
 * que se aplicó la promoción y unidades alcanzadas por ese descuento, dentro
 * del período. Ordenado por cantidad de usos descendente.
 */
export const getMoreUsedPromotions = async (query: PromotionsMoreUsedQuery) => {
  const { page, limit } = query;
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};
  const include = usageInclude(periodWhere);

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
 * Impacto sobre las ventas de una promoción (opcional). Con promotionId filtra
 * las filas de `order_promotions` de esa promoción; sin él agrega todas las
 * promociones aplicadas.
 *
 * `orders.total` ya viene neto (total - discount), así que:
 *   neto = SUM(total de pedidos alcanzados),
 *   descuento = SUM(order_promotions.discount_amount),
 *   bruto = neto + descuento.
 *
 * El descuento sale de `order_promotions`, no de `orders.discount`, para no
 * atribuir a una promo los descuentos de otras promos del mismo pedido.
 */
export const getPromotionSalesImpact = async (
  query: PromotionSalesImpactQuery,
): Promise<PromotionSalesImpactResult> => {
  const { promotionId } = query;
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};
  const promotionWhere = promotionId ? { promotionId } : {};
  const usageWhere = { ...VALID_SALES_WHERE, ...periodWhere };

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
