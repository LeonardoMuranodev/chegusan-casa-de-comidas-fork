import { Op, QueryTypes } from 'sequelize';
import { Branch, Order, OrderDetail, Product, StatusHistory, sequelize } from '../../models';
import { getOrderStatusConfig } from '../orderStatus.service';
import { buildPeriodFilter, resolveReportRange } from '../../utils/reportPeriod';
import { buildPaginatedResponse } from '../../utils/pagination';
import type {
  OrdersByBranchQuery,
  OrdersByStatusQuery,
  OrdersByDayQuery,
  AvgDeliveryTimeQuery,
  OrderStatusTimesQuery,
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

export interface OrdersByDayRow {
  /** Fecha calendario en formato YYYY-MM-DD (zona America/Argentina/Buenos_Aires). */
  date: string;
  ordersCount: number;
}

export interface OrdersByDayResponse {
  data: OrdersByDayRow[];
  totals: {
    ordersCount: number;
    days: number;
  };
}

export interface AvgDeliveryTimeResponse {
  avgSeconds: number;
  avgFormatted: string;
  ordersCount: number;
}

export interface OrderTimeAverage {
  avgSeconds: number;
  avgMinutes: number;
  avgFormatted: string;
  ordersCount: number;
}

export interface OrderStageTime extends OrderTimeAverage {
  fromStatus: string;
  toStatus: string;
}

export interface OrderStatusTimesResponse {
  scope: {
    branchId: string | null;
    branchName: string;
    ordersCount: number;
    stages: OrderStageTime[];
    confirmedToDelivered: OrderTimeAverage;
  };
  branches: Array<{
    branchId: string;
    branchName: string;
    ordersCount: number;
    confirmedToDelivered: OrderTimeAverage;
  }>;
  totals: {
    branchName: string;
    ordersCount: number;
    confirmedToDelivered: OrderTimeAverage;
  };
}

export interface CancelledOrdersRow {
  orderId: string;
  date: string;
  branchName: string;
  total: number;
  cancellationReason: string;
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

const pad2 = (value: number): string => String(value).padStart(2, '0');

/** Clave YYYY-MM-DD en la zona local del proceso (Docker fija America/Argentina/Buenos_Aires). */
const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

/**
 * GET /admin/reports/orders/by-day — pedidos agrupados por día.
 *
 * Cuenta todos los pedidos (incluidos los cancelados) y rellena con 0 los días
 * sin actividad para que la serie sea continua. Los días se calculan en la
 * zona America/Argentina/Buenos_Aires.
 */
export const getOrdersByDay = async (
  query: OrdersByDayQuery,
): Promise<OrdersByDayResponse> => {
  const { period, month, week, branchId } = query;

  // Sin período explícito se usa el mes actual: una serie histórica completa
  // podría devolver miles de puntos y no es lo que muestra el dashboard.
  const range = resolveReportRange(period ?? 'month', month, week);
  if (!range) {
    return { data: [], totals: { ordersCount: 0, days: 0 } };
  }

  const replacements: Record<string, unknown> = {
    start: range.start,
    end: range.end,
  };
  let branchSql = '';
  if (branchId) {
    branchSql = 'AND branch_id = :branchId';
    replacements.branchId = branchId;
  }

  const rows = (await sequelize.query(
    `
    SELECT
      to_char(timezone('America/Argentina/Buenos_Aires', creation_date), 'YYYY-MM-DD') AS day,
      COUNT(*)::int AS "ordersCount"
    FROM orders
    WHERE creation_date >= :start
      AND creation_date < :end
      ${branchSql}
    GROUP BY day
    ORDER BY day ASC
    `,
    { replacements, type: QueryTypes.SELECT },
  )) as Array<{ day: string; ordersCount: number }>;

  const counts = new Map(
    rows.map((row) => [row.day, Number(row.ordersCount ?? 0)]),
  );

  // Serie continua: se recorren las fechas del rango y se completa con 0.
  // Se itera en UTC sobre claves YYYY-MM-DD para evitar corrimientos por DST.
  // `range.end` es exclusivo, así que se resta 1 ms para no agregar el día
  // siguiente como bucket vacío.
  const last = new Date(Math.min(range.end.getTime(), Date.now()) - 1);
  const lastKey = toDateKey(last);
  const [startYear, startMonth, startDay] = toDateKey(range.start)
    .split('-')
    .map(Number);

  const data: OrdersByDayRow[] = [];
  for (
    let cursor = new Date(Date.UTC(startYear, startMonth - 1, startDay));
    cursor.toISOString().slice(0, 10) <= lastKey;
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  ) {
    const key = cursor.toISOString().slice(0, 10);
    data.push({ date: key, ordersCount: counts.get(key) ?? 0 });
  }

  return {
    data,
    totals: {
      ordersCount: data.reduce((sum, row) => sum + row.ordersCount, 0),
      days: data.length,
    },
  };
};

/**
 * GET /admin/reports/orders/avg-delivery-time — tiempo promedio de entrega.
 * Opcional branchId para filtrar por sucursal.
 * Calcula diferencia entre creationDate y el primer historial en un estado
 * marcado como completado del catálogo.
 */
export const getAvgDeliveryTime = async (query: AvgDeliveryTimeQuery) => {
  const { period, month, week, branchId } = query;
  const { completed } = await getOrderStatusConfig();

  const periodWhere = buildPeriodFilter(period, month, week) ?? {};

  const whereClause = {
    currentStatus: { [Op.in]: completed },
    ...periodWhere,
    ...(branchId ? { branchId } : {}),
  };

  const orders = (await Order.findAll({
    attributes: ['id', 'creationDate'],
    where: whereClause,
    raw: true,
  })) as unknown as Array<{ id: string; creationDate: Date }>;

  const orderIds = orders.map((order) => order.id);
  if (orderIds.length === 0) {
    return {
      avgSeconds: 0,
      avgFormatted: '0m 0s',
      ordersCount: 0,
    };
  }

  const deliveredRows = (await StatusHistory.findAll({
    where: { orderId: { [Op.in]: orderIds }, status: { [Op.in]: completed } },
    attributes: ['orderId', 'dateTime'],
    order: [['dateTime', 'ASC']],
    raw: true,
  })) as unknown as Array<{ orderId: string | null; dateTime: Date }>;

  const deliveredAtByOrder = new Map<string, Date>();
  for (const row of deliveredRows) {
    if (row.orderId && !deliveredAtByOrder.has(row.orderId)) {
      deliveredAtByOrder.set(row.orderId, new Date(row.dateTime));
    }
  }

  let totalSeconds = 0;
  let count = 0;

  for (const order of orders) {
    const deliveredAt = deliveredAtByOrder.get(order.id);
    if (deliveredAt) {
      const diffSeconds = Math.floor(
        (deliveredAt.getTime() - new Date(order.creationDate).getTime()) / 1000,
      );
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

const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m ${remainingSeconds}s`;
  return `${minutes}m ${remainingSeconds}s`;
};

const averageSeconds = (values: number[]): OrderTimeAverage => {
  const valid = values.filter((value) => Number.isFinite(value) && value > 0);
  const total = valid.reduce((sum, value) => sum + value, 0);
  const avgSeconds = valid.length > 0 ? Math.round(total / valid.length) : 0;
  return {
    avgSeconds,
    avgMinutes: Math.round((avgSeconds / 60) * 10) / 10,
    avgFormatted: formatDuration(avgSeconds),
    ordersCount: valid.length,
  };
};

interface OrderStageSample {
  fromStatus: string;
  toStatus: string;
  seconds: number;
}

interface OrderTiming {
  branchId: string | null;
  branchName: string;
  stages: OrderStageSample[];
  confirmedToDeliveredSeconds: number | null;
}

/**
 * GET /admin/reports/orders/status-times — tiempo promedio entre cambios de
 * estado y tiempo promedio confirmación → entrega.
 *
 * Sólo considera pedidos en un estado completado del catálogo. El período se
 * aplica sobre la fecha del primer historial completado, no sobre la creación
 * del pedido.
 */
export const getOrderStatusTimes = async (
  query: OrderStatusTimesQuery,
): Promise<OrderStatusTimesResponse> => {
  const { period, month, week, branchId } = query;
  const config = await getOrderStatusConfig();
  const selectedBranchName = branchId
    ? (await branchNameById([branchId])).get(branchId) ?? 'Sucursal seleccionada'
    : 'Todas las sucursales';

  const empty = averageSeconds([]);
  const emptyResponse = (): OrderStatusTimesResponse => ({
    scope: {
      branchId: branchId ?? null,
      branchName: selectedBranchName,
      ordersCount: 0,
      stages: [],
      confirmedToDelivered: empty,
    },
    branches: [],
    totals: {
      branchName: 'Todas las sucursales',
      ordersCount: 0,
      confirmedToDelivered: empty,
    },
  });

  const deliveryPeriodWhere = buildPeriodFilter(period, month, week, 'dateTime') ?? {};

  const deliveredRows = (await StatusHistory.findAll({
    attributes: ['orderId', 'dateTime'],
    where: { status: { [Op.in]: config.completed }, ...deliveryPeriodWhere },
    order: [['dateTime', 'ASC']],
    raw: true,
  })) as unknown as Array<{ orderId: string | null; dateTime: Date }>;

  const deliveredAtByOrder = new Map<string, Date>();
  for (const row of deliveredRows) {
    if (row.orderId && !deliveredAtByOrder.has(row.orderId)) {
      deliveredAtByOrder.set(row.orderId, new Date(row.dateTime));
    }
  }

  const orderIds = [...deliveredAtByOrder.keys()];
  if (orderIds.length === 0) return emptyResponse();

  const orders = (await Order.findAll({
    attributes: ['id', 'branchId'],
    where: { id: { [Op.in]: orderIds }, currentStatus: { [Op.in]: config.completed } },
    include: [
      {
        model: Branch,
        as: 'branch',
        attributes: ['id', 'name'],
        required: false,
      },
    ],
    raw: true,
    nest: true,
  })) as unknown as Array<{
    id: string;
    branchId: string | null;
    branch?: { name: string } | null;
  }>;

  const historyRows = (await StatusHistory.findAll({
    where: { orderId: { [Op.in]: orders.map((order) => order.id) } },
    attributes: ['orderId', 'status', 'dateTime', 'createdAt'],
    order: [
      ['dateTime', 'ASC'],
      ['createdAt', 'ASC'],
    ],
    raw: true,
  })) as unknown as Array<{
    orderId: string | null;
    status: string;
    dateTime: Date;
    createdAt: Date;
  }>;

  const historiesByOrder = new Map<string, typeof historyRows>();
  for (const history of historyRows) {
    if (!history.orderId) continue;
    const rows = historiesByOrder.get(history.orderId) ?? [];
    rows.push(history);
    historiesByOrder.set(history.orderId, rows);
  }

  const timings: OrderTiming[] = orders.map((order) => {
    const histories = (historiesByOrder.get(order.id) ?? [])
      .map((history) => ({
        status: history.status,
        dateTime: new Date(history.dateTime),
        createdAt: history.createdAt ? new Date(history.createdAt) : new Date(history.dateTime),
      }))
      .filter((history) => !Number.isNaN(history.dateTime.getTime()))
      .sort(
        (a, b) =>
          a.dateTime.getTime() - b.dateTime.getTime() ||
          a.createdAt.getTime() - b.createdAt.getTime(),
      );

    const stageByTransition = new Map<string, OrderStageSample>();
    for (let index = 0; index < histories.length - 1; index += 1) {
      const from = histories[index];
      const to = histories[index + 1];
      if (!from.status || !to.status || from.status === to.status) continue;
      // La creación registra el inicial y el confirmado de forma automática.
      if (
        from.status === config.initial?.name &&
        to.status === config.confirmed?.name
      )
        continue;
      if (config.byName.get(from.status)?.isCancellation) continue;
      if (config.byName.get(to.status)?.isCancellation) continue;

      const seconds = Math.floor(
        (to.dateTime.getTime() - from.dateTime.getTime()) / 1000,
      );
      if (seconds <= 0) continue;

      const key = `${from.status}\u0000${to.status}`;
      if (!stageByTransition.has(key)) {
        stageByTransition.set(key, {
          fromStatus: from.status,
          toStatus: to.status,
          seconds,
        });
      }
    }

    const confirmedAt = config.confirmed
      ? histories.find((history) => history.status === config.confirmed!.name)
      : undefined;
    const deliveredAt = histories.find((history) =>
      config.completed.includes(history.status),
    );
    const confirmedToDeliveredSeconds =
      confirmedAt && deliveredAt
        ? Math.floor((deliveredAt.dateTime.getTime() - confirmedAt.dateTime.getTime()) / 1000)
        : null;

    return {
      branchId: order.branchId ?? null,
      branchName: order.branch?.name ?? 'Sucursal eliminada',
      stages: [...stageByTransition.values()],
      confirmedToDeliveredSeconds:
        confirmedToDeliveredSeconds !== null && confirmedToDeliveredSeconds > 0
          ? confirmedToDeliveredSeconds
          : null,
    };
  });

  const aggregateStages = (rows: OrderTiming[]): OrderStageTime[] => {
    const buckets = new Map<
      string,
      { fromStatus: string; toStatus: string; values: number[] }
    >();

    for (const timing of rows) {
      for (const stage of timing.stages) {
        const key = `${stage.fromStatus}\u0000${stage.toStatus}`;
        const bucket = buckets.get(key) ?? {
          fromStatus: stage.fromStatus,
          toStatus: stage.toStatus,
          values: [],
        };
        bucket.values.push(stage.seconds);
        buckets.set(key, bucket);
      }
    }

    const statusOrder = new Map(config.statuses.map((status) => [status.name, status.sortOrder]));
    const fallbackOrder = Number.MAX_SAFE_INTEGER;

    return [...buckets.values()]
      .map((bucket) => ({
        fromStatus: bucket.fromStatus,
        toStatus: bucket.toStatus,
        ...averageSeconds(bucket.values),
      }))
      .sort(
        (a, b) =>
          (statusOrder.get(a.fromStatus) ?? fallbackOrder) -
            (statusOrder.get(b.fromStatus) ?? fallbackOrder) ||
          (statusOrder.get(a.toStatus) ?? fallbackOrder) -
            (statusOrder.get(b.toStatus) ?? fallbackOrder) ||
          a.fromStatus.localeCompare(b.fromStatus),
      );
  };

  const aggregateConfirmed = (rows: OrderTiming[]): OrderTimeAverage =>
    averageSeconds(
      rows
        .map((timing) => timing.confirmedToDeliveredSeconds)
        .filter((seconds): seconds is number => seconds !== null),
    );

  const scopeRows = branchId
    ? timings.filter((timing) => timing.branchId === branchId)
    : timings;

  const branchesById = new Map<
    string,
    { branchId: string; branchName: string; rows: OrderTiming[] }
  >();
  for (const timing of timings) {
    if (!timing.branchId) continue;
    const branch = branchesById.get(timing.branchId) ?? {
      branchId: timing.branchId,
      branchName: timing.branchName,
      rows: [],
    };
    branch.rows.push(timing);
    branchesById.set(timing.branchId, branch);
  }

  return {
    scope: {
      branchId: branchId ?? null,
      branchName: selectedBranchName,
      ordersCount: scopeRows.length,
      stages: aggregateStages(scopeRows),
      confirmedToDelivered: aggregateConfirmed(scopeRows),
    },
    branches: [...branchesById.values()]
      .map((branch) => ({
        branchId: branch.branchId,
        branchName: branch.branchName,
        ordersCount: branch.rows.length,
        confirmedToDelivered: aggregateConfirmed(branch.rows),
      }))
      .sort((a, b) => b.confirmedToDelivered.avgSeconds - a.confirmedToDelivered.avgSeconds),
    totals: {
      branchName: 'Todas las sucursales',
      ordersCount: timings.length,
      confirmedToDelivered: aggregateConfirmed(timings),
    },
  };
};

/**
 * GET /admin/reports/orders/cancelled — pedidos cancelados.
 * Lista paginada con detalles básicos.
 */
export const getCancelledOrders = async (query: CancelledOrdersQuery) => {
  const { period, month, week, page = 1, limit = 20, branchId } = query;
  const { cancellations } = await getOrderStatusConfig();

  const periodWhere = buildPeriodFilter(period, month, week) ?? {};

  const whereClause = {
    currentStatus: { [Op.in]: cancellations },
    ...periodWhere,
    ...(branchId ? { branchId } : {}),
  };

  const rows = await Order.findAll({
    attributes: ['id', 'creationDate', 'total', 'cancellationReason'],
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

  const data: CancelledOrdersRow[] = (rows as unknown as Array<{ id: string; creationDate: Date; total: number; cancellationReason: string | null; branch: { name: string } }>).map((row) => ({
    orderId: row.id,
    date: row.creationDate.toISOString(),
    branchName: row.branch?.name ?? '—',
    total: Math.round(row.total ?? 0),
    // El backend nunca devuelve null: los pedidos cancelados antes de esta
    // funcionalidad no tienen motivo y se muestra un texto explícito.
    cancellationReason:
      row.cancellationReason?.trim() || 'Sin motivo registrado',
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