import { Op } from 'sequelize';
import { Branch, Order, OrderDetail, Product, sequelize } from '../../models';
import { getOrderStatusConfig } from '../orderStatus.service';
import { buildPeriodFilter } from '../../utils/reportPeriod';
import { buildPaginatedResponse } from '../../utils/pagination';
import type {
  AttendedOrdersQuery,
  ProductsByBranchQuery,
  SalesByBranchQuery,
} from '../../schemas/reports/branches.schema';

export interface BranchSalesRow {
  branchId: string;
  branchName: string;
  ordersCount: number;
  revenue: number;
  averageTicket: number;
}

export interface BranchProductRow {
  branchId: string;
  branchName: string;
  productId: string;
  productName: string;
  unitsSold: number;
  revenue: number;
  isInactive: boolean;
}

export interface AttendedOrdersRow {
  branchId: string;
  branchName: string;
  attendedCount: number;
}

/** Filtro de "venta válida" construido con los estados no-venta del catálogo. */
const validSalesWhere = async (): Promise<{ currentStatus: unknown }> => ({
  currentStatus: { [Op.notIn]: (await getOrderStatusConfig()).nonSale },
});

interface RawBranchAggRow {
  branchId: string;
  ordersCount: string | number | null;
  revenue: string | number | null;
}

const branchNameById = async (ids: string[]): Promise<Map<string, string>> => {
  if (ids.length === 0) return new Map();
  const branches = await Branch.findAll({
    where: { id: ids },
    attributes: ['id', 'name'],
    paranoid: false,
  });
  return new Map(
    branches.map((b) => [b.id, (b as unknown as { name: string }).name]),
  );
};

/**
 * Ventas por sucursal: cantidad de pedidos válidos (no cancelados),
 * facturación y ticket promedio, ordenado por facturación descendente.
 * Incluye sucursales inactivas o con borrado lógico si tienen ventas.
 */
export const getSalesByBranch = async (query: SalesByBranchQuery) => {
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};

  const rows = (await Order.findAll({
    attributes: [
      'branchId',
      [sequelize.fn('COUNT', sequelize.col('id')), 'ordersCount'],
      [sequelize.fn('SUM', sequelize.col('total')), 'revenue'],
    ],
    where: { ...(await validSalesWhere()), ...periodWhere },
    group: ['branchId'],
    order: [[sequelize.fn('SUM', sequelize.col('total')), 'DESC']],
    raw: true,
  })) as unknown as RawBranchAggRow[];

  const names = await branchNameById(rows.map((r) => r.branchId));

  const data: BranchSalesRow[] = rows.map((row) => {
    const ordersCount = Number(row.ordersCount ?? 0);
    const revenue = Math.round(Number(row.revenue ?? 0));
    return {
      branchId: row.branchId,
      branchName: names.get(row.branchId) ?? 'Sucursal eliminada',
      ordersCount,
      revenue,
      averageTicket: ordersCount > 0 ? Math.round(revenue / ordersCount) : 0,
    };
  });

  return {
    data,
    totals: {
      ordersCount: data.reduce((sum, r) => sum + r.ordersCount, 0),
      revenue: data.reduce((sum, r) => sum + r.revenue, 0),
    },
  };
};

interface RawProductAggRow {
  productId: string;
  branchId?: string;
  unitsSold: string | number | null;
  revenue: string | number | null;
}

/**
 * Productos vendidos por sucursal, ordenados por unidades (no facturación),
 * con el mismo criterio de venta válida del resto del sistema.
 *
 * - Con branchId: ranking de productos de esa sucursal (paginado).
 * - Sin branchId: comparativa sucursal x producto (solo combos con ventas).
 */
export const getProductsByBranch = async (query: ProductsByBranchQuery) => {
  const { branchId, page, limit } = query;
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};
  const orderWhere: Record<string, unknown> = {
    ...(await validSalesWhere()),
    ...periodWhere,
  };
  if (branchId) orderWhere.branchId = branchId;

  const unitsSum = sequelize.fn('SUM', sequelize.col('OrderDetail.quantity'));
  const revenueSum = sequelize.fn(
    'SUM',
    sequelize.literal('"OrderDetail"."quantity" * "OrderDetail"."unit_price"'),
  );

  const orderInclude = {
    model: Order,
    as: 'order',
    attributes: [],
    where: orderWhere,
  };

  if (branchId) {
    const rows = (await OrderDetail.findAll({
      attributes: ['productId', [unitsSum, 'unitsSold'], [revenueSum, 'revenue']],
      include: [
        orderInclude,
        { model: Product, as: 'product', attributes: [] },
      ],
      // Nombres físicos en group/col con prefijo: el modelo es underscored.
      // product.name va en el GROUP BY porque se usa en el ORDER BY.
      group: ['OrderDetail.product_id', 'product.name'],
      // Desempate por nombre como el ranking global: paginación estable.
      order: [
        [unitsSum, 'DESC'],
        [{ model: Product, as: 'product' }, 'name', 'ASC'],
      ],
      limit,
      offset: (page - 1) * limit,
      subQuery: false,
      raw: true,
    })) as unknown as RawProductAggRow[];

    const total = await OrderDetail.count({
      distinct: true,
      col: 'product_id',
      include: [orderInclude],
    });

    const products = await Product.findAll({
      where: { id: rows.map((r) => r.productId) },
      attributes: ['id', 'name', 'isAvailable'],
    });
    const byId = new Map(
      products.map((p) => [
        p.id,
        p as unknown as { name: string; isAvailable: boolean },
      ]),
    );
    const names = await branchNameById(branchId ? [branchId] : []);
    const branchName = names.get(branchId) ?? 'Sucursal eliminada';

    const data: BranchProductRow[] = rows.map((row) => {
      const product = byId.get(row.productId);
      return {
        branchId,
        branchName,
        productId: row.productId,
        productName: product?.name ?? 'Producto eliminado',
        unitsSold: Number(row.unitsSold ?? 0),
        revenue: Math.round(Number(row.revenue ?? 0)),
        isInactive: product?.isAvailable === false,
      };
    });

    return buildPaginatedResponse(data, page, limit, total);
  }

  // Modo comparativa: una fila por cada par (sucursal, producto) con ventas.
  const compareInclude = {
    ...orderInclude,
    attributes: ['branchId'],
  };
  const rows = (await OrderDetail.findAll({
    attributes: ['productId', [unitsSum, 'unitsSold'], [revenueSum, 'revenue']],
    include: [compareInclude],
    group: ['order.branch_id', 'OrderDetail.product_id'],
    order: [
      [unitsSum, 'DESC'],
      ['productId', 'ASC'],
    ],
    limit,
    offset: (page - 1) * limit,
    subQuery: false,
    raw: true,
  })) as unknown as RawProductAggRow[];

  const allPairs = (await OrderDetail.findAll({
    attributes: ['productId'],
    include: [compareInclude],
    group: ['order.branch_id', 'OrderDetail.product_id'],
    raw: true,
  })) as unknown as Array<Record<string, unknown>>;
  const total = allPairs.length;

  const productIds = [...new Set(rows.map((r) => r.productId))];
  const products = productIds.length
    ? await Product.findAll({
        where: { id: productIds },
        attributes: ['id', 'name', 'isAvailable'],
      })
    : [];
  const productsById = new Map(
    products.map((p) => [
      p.id,
      p as unknown as { name: string; isAvailable: boolean },
    ]),
  );
  // Con raw:true, la columna del modelo incluido llega como 'order.branchId'.
  const rowBranchId = (row: RawProductAggRow): string =>
    (row as unknown as { 'order.branchId': string })['order.branchId'];
  const branchIds = [...new Set(rows.map(rowBranchId).filter(Boolean))];
  const names = await branchNameById(branchIds);

  const data: BranchProductRow[] = rows.map((row) => {
    const product = productsById.get(row.productId);
    const id = rowBranchId(row);
    return {
      branchId: id,
      branchName: names.get(id) ?? 'Sucursal eliminada',
      productId: row.productId,
      productName: product?.name ?? 'Producto eliminado',
      unitsSold: Number(row.unitsSold ?? 0),
      revenue: Math.round(Number(row.revenue ?? 0)),
      isInactive: product?.isAvailable === false,
    };
  });

  return buildPaginatedResponse(data, page, limit, total);
};

/**
 * Cantidad de pedidos atendidos: sólo estados marcados como completados en el
 * catálogo (no todo lo no cancelado), con desglose por sucursal. Acepta el
 * mismo filtro de período que el resto de reportes.
 */
export const getAttendedOrders = async (query: AttendedOrdersQuery) => {
  const periodWhere = buildPeriodFilter(query.period, query.month, query.week) ?? {};
  const { completed } = await getOrderStatusConfig();
  const where = { currentStatus: { [Op.in]: completed }, ...periodWhere };

  const [total, grouped] = await Promise.all([
    Order.count({ where }),
    Order.findAll({
      attributes: [
        'branchId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'attendedCount'],
      ],
      where,
      group: ['branchId'],
      order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
      raw: true,
    }) as unknown as Promise<Array<{ branchId: string; attendedCount: string | number | null }>>,
  ]);

  const names = await branchNameById(grouped.map((r) => r.branchId));

  const byBranch: AttendedOrdersRow[] = grouped.map((row) => ({
    branchId: row.branchId,
    branchName: names.get(row.branchId) ?? 'Sucursal eliminada',
    attendedCount: Number(row.attendedCount ?? 0),
  }));

  return { data: byBranch, total };
};
