import { Op } from 'sequelize';
import { Branch, Order, OrderDetail, Product, StatusHistory, sequelize } from '../../models';
import { getOrderStatusConfig } from '../orderStatus.service';
import { buildPeriodFilter } from '../../utils/reportPeriod';
import { buildPaginatedResponse } from '../../utils/pagination';
import type {
  OrdersByBranchQuery,
  OrdersByStatusQuery,
  AvgDeliveryTimeQuery,
  CancelledOrdersQuery,
} from '../../schemas/reports/orders.schema';

export interface OrdersByBranchRow {
  branchId: string;
  branchName: string;
  ordersCount: number;
  revenue: number;
  averageTicket: number;
}

export interface OrdersByBranchTotals {
  ordersCount: number;
  revenue: number;
}

export interface OrdersByBranchResponse {
  data: OrdersByBranchRow[];
  totals: OrdersByBranchTotals;
}

export interface OrdersByStatusRow {
  status: string;
  count: number;
  percentage: number;
}

export interface OrdersByStatusResponse {
  data: OrdersByStatusRow[];
  totals: {
    ordersCount: number;
  };
}

export interface AvgDeliveryTimeResponse {
  avgSeconds: number;
  avgFormatted: string;
  ordersCount: number;
}

export interface CancelledOrdersRow {
  orderId: string;
  date: string;
  branchName: string;
  total: number;
  cancellationReason: string | null;
}

export interface CancelledOrdersTotals {
  count: number;
  revenueLost: number;
}

export interface CancelledOrdersResponse {
  data: CancelledOrdersRow[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  totals: CancelledOrdersTotals;
}

/** Filtro de "venta válida" construido con los estados no-venta del catálogo. */
const validSalesWhere = async (): Promise<{ currentStatus: unknown }> => ({
  currentStatus: { [Op.notIn]: (await getOrderStatusConfig()).nonSale },
});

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
 * GET /admin/reports/orders/by-branch — pedidos agrupados por sucursal.
 * Incluye conteo, facturación y ticket promedio.
 * Filtrable por período y sucursal.
 */
export const getOrdersByBranch = async (query: OrdersByBranchQuery) => {
  const { period, month, week, branchId } = query;

  const periodWhere = buildPeriodFilter(period, month, week) ?? {};

  const whereClause = {
    ...(await validSalesWhere()),
    ...periodWhere,
    ...(branchId ? { branchId } : {}),
  };

  const rows = (await Order.findAll({
    attributes: [
      'branchId',
      [sequelize.fn('COUNT', sequelize.col('id')), 'ordersCount'],
      [sequelize.fn('SUM', sequelize.col('total')), 'revenue'],
    ],
    where: whereClause,
    group: ['branchId'],
    order: [[sequelize.fn('SUM', sequelize.col('total')), 'DESC']],
    raw: true,
  })) as unknown as Array<{ branchId: string; ordersCount: string | number | null; revenue: string | number | null }>;

  const names = await branchNameById(rows.map((r) => r.branchId));

  const data: OrdersByBranchRow[] = rows.map((row) => {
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

/**
 * GET /admin/reports/orders/by-status — pedidos agrupados por estado.
 * No paginación: devuelve todos los estados con conteo y porcentaje.
 */
export const getOrdersByStatus = async (query: OrdersByStatusQuery) => {
  const { period, month, week } = query;

  const periodWhere = buildPeriodFilter(period, month, week) ?? {};

  const whereClause = { ...periodWhere };

  const rows = (await Order.findAll({
    attributes: [
      'currentStatus',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
    ],
    where: whereClause,
    group: ['currentStatus'],
    raw: true,
  })) as unknown as Array<{ currentStatus: string; count: string | number | null }>;

  const total = rows.reduce((sum, row) => sum + Number(row.count ?? 0), 0);

  // Catálogo configurado + estados observados en la BD: así un estado borrado
  // o desactivado que todavía tiene pedidos no desaparece del gráfico.
  const config = await getOrderStatusConfig();
  const catalog = config.statuses.filter((s) => !s.isCancellation).map((s) => s.name);
  const observed = rows.map((r) => r.currentStatus);
  const statuses = [...new Set([...catalog, ...observed])].sort(
    (a, b) =>
      (config.byName.get(a)?.sortOrder ?? Number.MAX_SAFE_INTEGER) -
      (config.byName.get(b)?.sortOrder ?? Number.MAX_SAFE_INTEGER),
  );

  const data: OrdersByStatusRow[] = statuses.map((status) => {
    const row = rows.find((r) => r.currentStatus === status);
    const count = Number(row?.count ?? 0);
    return {
      status,
      count,
      percentage: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    };
  });

  return {
    data,
    totals: { ordersCount: total },
  };
};

/**
 * GET /admin/reports/orders/avg-delivery-time — tiempo promedio de entrega.
 * Opcional branchId para filtrar por sucursal.
 * Calcula diferencia entre creationDate y primer status_histories con status='Entregado'.
 */
export const getAvgDeliveryTime = async (query: AvgDeliveryTimeQuery) => {
  const { period, month, week, branchId } = query;

  const periodWhere = buildPeriodFilter(period, month, week) ?? {};

  const whereClause = {
    currentStatus: 'Entregado',
    ...periodWhere,
    ...(branchId ? { branchId } : {}),
  };

  const orders = await Order.findAll({
    attributes: ['id', 'creationDate'],
    where: whereClause,
    include: [
      {
        model: StatusHistory,
        as: 'statusHistories',
        attributes: ['status', 'dateTime'],
        where: { status: 'Entregado' },
        required: true,
        order: [['dateTime', 'ASC']],
        limit: 1,
      },
    ],
    raw: true,
    nest: true,
  });

  let totalSeconds = 0;
  let count = 0;

  for (const order of orders as unknown as Array<{ id: string; creationDate: Date; statusHistories: Array<{ status: string; dateTime: Date }> }>) {
    if (order.statusHistories && order.statusHistories.length > 0) {
      const deliveredAt = order.statusHistories[0].dateTime;
      const createdAt = order.creationDate;
      const diffSeconds = Math.floor((new Date(deliveredAt).getTime() - new Date(createdAt).getTime()) / 1000);
      if (diffSeconds > 0) {
        totalSeconds += diffSeconds;
        count++;
      }
    }
  }

  const avgSeconds = count > 0 ? Math.round(totalSeconds / count) : 0;
  const minutes = Math.floor(avgSeconds / 60);
  const seconds = avgSeconds % 60;
  const avgFormatted = `${minutes}m ${seconds}s`;

  return {
    avgSeconds,
    avgFormatted,
    ordersCount: count,
  };
};

/**
 * GET /admin/reports/orders/cancelled — pedidos cancelados.
 * Lista paginada con detalles básicos.
 */
export const getCancelledOrders = async (query: CancelledOrdersQuery) => {
  const { period, month, week, page = 1, limit = 20, branchId } = query;

  const periodWhere = buildPeriodFilter(period, month, week) ?? {};

  const whereClause = {
    currentStatus: 'Cancelado',
    ...periodWhere,
    ...(branchId ? { branchId } : {}),
  };

  const rows = await Order.findAll({
    attributes: ['id', 'creationDate', 'total'],
    where: whereClause,
    include: [
      {
        model: Branch,
        as: 'branch',
        attributes: ['id', 'name'],
        required: true,
      },
    ],
    order: [['creationDate', 'DESC']],
    limit,
    offset: (page - 1) * limit,
    subQuery: false,
    raw: true,
    nest: true,
  });

  const total = await Order.count({
    where: whereClause,
  });

  const data: CancelledOrdersRow[] = (rows as unknown as Array<{ id: string; creationDate: Date; total: number; branch: { name: string } }>).map((row) => ({
    orderId: row.id,
    date: row.creationDate.toISOString(),
    branchName: row.branch?.name ?? '—',
    total: Math.round(row.total ?? 0),
    cancellationReason: null, // TODO: agregar campo reason si existe en status_histories
  }));

  const totalsRow = await Order.findOne({
    attributes: [
      [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('total')), 0), 'revenueLost'],
    ],
    where: whereClause,
    raw: true,
  }) as unknown as { revenueLost: string | number } | null;

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    totals: {
      count: total,
      revenueLost: Math.round(Number(totalsRow?.revenueLost ?? 0)),
    },
  };
};