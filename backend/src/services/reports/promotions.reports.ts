import { Op } from 'sequelize';
import { Order, OrderDetail, Product, Promotion, sequelize } from '../../models';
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
 * Vínculo real promoción <-> pedido: no existe `orders.promotion_id`. Un pedido
 * "usa" una promoción cuando contiene al menos un detalle de alguno de sus
 * productos (`order_details.product_id` -> `promotion_products.product_id`).
 * Por eso el reporte se arma desde `promotion_products` vía la asociación
 * belongsToMany Product.promotions y los detalles del pedido.
 */
const usageInclude = (periodWhere: Record<string, unknown>) => [
  {
    model: Product,
    as: 'products',
    attributes: [],
    through: { attributes: [] },
    required: true,
    include: [
      {
        model: OrderDetail,
        as: 'orderDetails',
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
  netTotal: string | number | null;
  discountTotal: string | number | null;
}

/**
 * Promociones más utilizadas: cantidad de pedidos válidos (no cancelados) que
 * incluyen algún producto de la promoción y unidades vendidas de esos productos,
 * dentro del período. Ordenado por cantidad de usos descendente.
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
          sequelize.fn('DISTINCT', sequelize.col('products->orderDetails.order_id')),
        ),
        'ordersCount',
      ],
      [sequelize.fn('SUM', sequelize.col('products->orderDetails.quantity')), 'unitsUsed'],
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
 * los pedidos que usaron esa promoción; sin él agrega todos los pedidos que
 * usaron alguna promoción.
 *
 * `orders.total` ya viene neto (total - discount), así que:
 *   neto = SUM(total), descuento = SUM(discount), bruto = neto + descuento.
 */
export const getPromotionSalesImpact = async (
  query: PromotionSalesImpactQuery,
): Promise<PromotionSalesImpactResult> => {
  const { promotionId } = query;
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};

  // Nombres físicos (order_details, promotion_products) para el EXISTS.
  const promotionExists = promotionId
    ? sequelize.literal(`EXISTS (
        SELECT 1
        FROM order_details AS impact_detail
        INNER JOIN promotion_products AS impact_promotion
          ON impact_promotion.product_id = impact_detail.product_id
        WHERE impact_detail.order_id = "Order"."id"
          AND impact_promotion.promotion_id = ${sequelize.escape(promotionId)}
      )`)
    : sequelize.literal(`EXISTS (
        SELECT 1
        FROM order_details AS impact_detail
        INNER JOIN promotion_products AS impact_promotion
          ON impact_promotion.product_id = impact_detail.product_id
        WHERE impact_detail.order_id = "Order"."id"
      )`);

  const row = (await Order.findOne({
    attributes: [
      [sequelize.fn('COUNT', sequelize.col('id')), 'ordersCount'],
      [sequelize.fn('SUM', sequelize.col('total')), 'netTotal'],
      [sequelize.fn('SUM', sequelize.col('discount')), 'discountTotal'],
    ],
    where: {
      ...VALID_SALES_WHERE,
      ...periodWhere,
      [Op.and]: [promotionExists],
    },
    raw: true,
  })) as unknown as RawImpactRow | null;

  const ordersCount = Number(row?.ordersCount ?? 0);
  const netTotal = Math.round(Number(row?.netTotal ?? 0));
  const discountTotal = Math.round(Number(row?.discountTotal ?? 0));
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
