import { QueryTypes } from 'sequelize';
import { Role, sequelize } from '../../models';
import { getOrderStatusConfig } from '../orderStatus.service';
import {
  resolveReportRange,
  type ReportDateRange,
} from '../../utils/reportPeriod';
import { buildPaginatedResponse } from '../../utils/pagination';
import { ApiError } from '../../utils/ApiError';
import type { PeriodQuery } from '../../schemas/reports/period.schema';
import type {
  CustomersActivityQuery,
  CustomersOverviewQuery,
  CustomersPreferencesQuery,
  InactiveCustomersQuery,
  TopCustomersQuery,
} from '../../schemas/reports/customers.schema';

const CUSTOMER_ROLE_NAME = 'usuario';
const BUSINESS_TIMEZONE = 'America/Argentina/Buenos_Aires';
const DAY_LABELS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];
const HOUR_LABELS = Array.from(
  { length: 24 },
  (_, hour) => `${String(hour).padStart(2, '0')}:00`,
);

const roundMoney = (value: number): number => Math.round(value);
const roundOne = (value: number): number => Math.round(value * 10) / 10;
const roundTwo = (value: number): number => Math.round(value * 100) / 100;

const percentage = (part: number, total: number): number =>
  total > 0 ? roundOne((part / total) * 100) : 0;

interface CustomerContext {
  replacements: Record<string, unknown>;
  nonSaleSql: string;
  periodSql: string;
  range?: ReportDateRange;
}

const buildCustomerContext = async (
  query: PeriodQuery = {},
): Promise<CustomerContext> => {
  const role = await Role.findOne({
    where: { name: CUSTOMER_ROLE_NAME },
    attributes: ['id'],
  });
  if (!role) {
    throw new ApiError(
      'CUSTOMER_ROLE_NOT_FOUND',
      'No existe el rol de cliente registrado.',
      500,
    );
  }

  const { nonSale } = await getOrderStatusConfig();
  const replacements: Record<string, unknown> = {
    customerRoleId: role.id,
  };

  const nonSalePlaceholders = nonSale.map((status, index) => {
    const key = `nonSaleStatus${index}`;
    replacements[key] = status;
    return `:${key}`;
  });

  const statusSql = nonSale.length
    ? `AND o.current_status NOT IN (${nonSalePlaceholders.join(', ')})`
    : '';

  let branchSql = '';
  if (query.branchId) {
    replacements.branchId = query.branchId;
    branchSql = 'AND o.branch_id = :branchId';
  }

  const nonSaleSql = [statusSql, branchSql].filter(Boolean).join(' ');

  const range = resolveReportRange(query.period, query.month, query.week);
  let periodSql = '';
  if (range) {
    replacements.rangeStart = range.start;
    replacements.rangeEnd = range.end;
    periodSql =
      'AND o.creation_date >= :rangeStart AND o.creation_date < :rangeEnd';
  }

  return { replacements, nonSaleSql, periodSql, range };
};

const select = async <T>(
  sql: string,
  replacements: Record<string, unknown>,
): Promise<T[]> =>
  (await sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  })) as unknown as T[];

export interface CustomerOverviewResponse {
  scope: {
    ordersCount: number;
    customersCount: number;
    revenue: number;
  };
  ticket: {
    averagePerOrder: number;
    averagePerCustomer: number;
  };
  frequency: {
    ordersPerCustomer: number;
    weeklyRate: number | null;
    monthlyRate: number | null;
    distribution: Array<{
      label: string;
      customers: number;
      percentage: number;
    }>;
  };
  newVsRecurring: {
    new: {
      ordersCount: number;
      customersCount: number;
      revenue: number;
      ordersPercentage: number;
      revenuePercentage: number;
    };
    recurring: {
      ordersCount: number;
      customersCount: number;
      revenue: number;
      ordersPercentage: number;
      revenuePercentage: number;
    };
  };
}

interface RawTotalsRow {
  ordersCount: string | number | null;
  customersCount: string | number | null;
  revenue: string | number | null;
}

interface RawCustomerOrdersRow {
  ordersCount: string | number | null;
}

interface RawCohortRow {
  type: 'new' | 'recurring';
  ordersCount: string | number | null;
  customersCount: string | number | null;
  revenue: string | number | null;
}

/**
 * GET /admin/reports/customers/overview — ticket promedio, frecuencia y
 * nuevos vs. recurrentes de clientes registrados.
 *
 * "Nuevo" significa que el pedido es la primera compra válida histórica del
 * cliente; "recurrente" implica que ya tenía al menos una compra válida previa.
 */
export const getCustomersOverview = async (
  query: CustomersOverviewQuery,
): Promise<CustomerOverviewResponse> => {
  const { replacements, nonSaleSql, periodSql, range } =
    await buildCustomerContext(query);

  const [totals] = await select<RawTotalsRow>(
    `
    SELECT
      COUNT(*)::int AS "ordersCount",
      COUNT(DISTINCT o.user_id)::int AS "customersCount",
      COALESCE(SUM(o.total), 0)::numeric AS revenue
    FROM orders o
    INNER JOIN usuarios u ON u.id = o.user_id
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${nonSaleSql}
      ${periodSql}
    `,
    replacements,
  );

  const ordersCount = Number(totals?.ordersCount ?? 0);
  const customersCount = Number(totals?.customersCount ?? 0);
  const revenue = Number(totals?.revenue ?? 0);

  const perCustomer = await select<RawCustomerOrdersRow>(
    `
    SELECT COUNT(*)::int AS "ordersCount"
    FROM orders o
    INNER JOIN usuarios u ON u.id = o.user_id
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${nonSaleSql}
      ${periodSql}
    GROUP BY o.user_id
    `,
    replacements,
  );

  const buckets = [
    { label: '1 pedido', min: 1, max: 1 },
    { label: '2 a 3 pedidos', min: 2, max: 3 },
    { label: '4 a 6 pedidos', min: 4, max: 6 },
    { label: '7 o más', min: 7, max: Number.POSITIVE_INFINITY },
  ];

  const distribution = buckets.map(({ label, min, max }) => {
    const customers = perCustomer.filter((row) => {
      const count = Number(row.ordersCount ?? 0);
      return count >= min && count <= max;
    }).length;
    return {
      label,
      customers,
      percentage: percentage(customers, customersCount),
    };
  });

  const cohorts = await select<RawCohortRow>(
    `
    WITH all_valid AS (
      SELECT
        o.id,
        o.user_id,
        o.total,
        o.creation_date,
        ROW_NUMBER() OVER (
          PARTITION BY o.user_id
          ORDER BY o.creation_date ASC, o.id ASC
        ) AS row_number
      FROM orders o
      INNER JOIN usuarios u ON u.id = o.user_id
      WHERE u.role_id = :customerRoleId
        AND u.deleted_at IS NULL
        ${nonSaleSql}
    ),
    period_orders AS (
      SELECT *
      FROM all_valid
      ${range ? 'WHERE creation_date >= :rangeStart AND creation_date < :rangeEnd' : ''}
    )
    SELECT
      CASE WHEN row_number = 1 THEN 'new' ELSE 'recurring' END AS type,
      COUNT(*)::int AS "ordersCount",
      COUNT(DISTINCT user_id)::int AS "customersCount",
      COALESCE(SUM(total), 0)::numeric AS revenue
    FROM period_orders
    GROUP BY 1
    `,
    replacements,
  );

  const newRow = cohorts.find((row) => row.type === 'new');
  const recurringRow = cohorts.find((row) => row.type === 'recurring');
  const newOrders = Number(newRow?.ordersCount ?? 0);
  const recurringOrders = Number(recurringRow?.ordersCount ?? 0);
  const newRevenue = Number(newRow?.revenue ?? 0);
  const recurringRevenue = Number(recurringRow?.revenue ?? 0);

  const ordersPerCustomer = customersCount > 0 ? ordersCount / customersCount : 0;

  return {
    scope: {
      ordersCount,
      customersCount,
      revenue: roundMoney(revenue),
    },
    ticket: {
      averagePerOrder:
        ordersCount > 0 ? roundMoney(revenue / ordersCount) : 0,
      averagePerCustomer:
        customersCount > 0 ? roundMoney(revenue / customersCount) : 0,
    },
    frequency: {
      ordersPerCustomer: roundTwo(ordersPerCustomer),
      weeklyRate: range ? roundTwo((ordersPerCustomer * 7) / range.days) : null,
      monthlyRate: range
        ? roundTwo((ordersPerCustomer * 30) / range.days)
        : null,
      distribution,
    },
    newVsRecurring: {
      new: {
        ordersCount: newOrders,
        customersCount: Number(newRow?.customersCount ?? 0),
        revenue: roundMoney(newRevenue),
        ordersPercentage: percentage(newOrders, ordersCount),
        revenuePercentage: percentage(newRevenue, revenue),
      },
      recurring: {
        ordersCount: recurringOrders,
        customersCount: Number(recurringRow?.customersCount ?? 0),
        revenue: roundMoney(recurringRevenue),
        ordersPercentage: percentage(recurringOrders, ordersCount),
        revenuePercentage: percentage(recurringRevenue, revenue),
      },
    },
  };
};

export interface TopCustomerRow {
  rank: number;
  userId: string;
  name: string;
  email: string;
  ordersCount: number;
  totalSpent: number;
  averageTicket: number;
  lastOrderDate: Date;
}

export interface TopCustomersResponse {
  data: TopCustomerRow[];
  totals: {
    customersCount: number;
    revenue: number;
  };
}

interface RawTopCustomerRow {
  userId: string;
  name: string;
  email: string;
  ordersCount: string | number | null;
  totalSpent: string | number | null;
  lastOrderDate: Date;
}

/**
 * GET /admin/reports/customers/top — ranking histórico por gasto total.
 * No aplica filtro de período: el objetivo es el lifetime value.
 */
export const getTopCustomers = async (
  query: TopCustomersQuery,
): Promise<TopCustomersResponse> => {
  const { replacements, nonSaleSql } = await buildCustomerContext(query);

  const rows = await select<RawTopCustomerRow>(
    `
    SELECT
      u.id AS "userId",
      CONCAT(u.first_name, ' ', u.last_name) AS name,
      u.email,
      COUNT(o.id)::int AS "ordersCount",
      COALESCE(SUM(o.total), 0)::numeric AS "totalSpent",
      MAX(o.creation_date) AS "lastOrderDate"
    FROM orders o
    INNER JOIN usuarios u ON u.id = o.user_id
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${nonSaleSql}
    GROUP BY u.id, u.first_name, u.last_name, u.email
    ORDER BY "totalSpent" DESC, "ordersCount" DESC, name ASC
    LIMIT :limit
    `,
    { ...replacements, limit: query.limit },
  );

  const [totals] = await select<RawTotalsRow>(
    `
    SELECT
      COUNT(DISTINCT o.user_id)::int AS "customersCount",
      COALESCE(SUM(o.total), 0)::numeric AS revenue
    FROM orders o
    INNER JOIN usuarios u ON u.id = o.user_id
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${nonSaleSql}
    `,
    replacements,
  );

  return {
    data: rows.map((row, index) => {
      const ordersCount = Number(row.ordersCount ?? 0);
      const totalSpent = Number(row.totalSpent ?? 0);
      return {
        rank: index + 1,
        userId: row.userId,
        name: row.name,
        email: row.email,
        ordersCount,
        totalSpent: roundMoney(totalSpent),
        averageTicket: ordersCount > 0 ? roundMoney(totalSpent / ordersCount) : 0,
        lastOrderDate: row.lastOrderDate,
      };
    }),
    totals: {
      customersCount: Number(totals?.customersCount ?? 0),
      revenue: roundMoney(Number(totals?.revenue ?? 0)),
    },
  };
};

export interface CustomersActivityResponse {
  scope: {
    ordersCount: number;
  };
  byDay: Array<{
    dayOfWeek: number;
    label: string;
    ordersCount: number;
    percentage: number;
  }>;
  byHour: Array<{
    hour: number;
    label: string;
    ordersCount: number;
    percentage: number;
  }>;
  peakDay: {
    dayOfWeek: number;
    label: string;
    ordersCount: number;
  } | null;
  peakHour: {
    hour: number;
    label: string;
    ordersCount: number;
  } | null;
}

interface RawActivityRow {
  dayOfWeek: string | number;
  hour: string | number;
  ordersCount: string | number | null;
}

/**
 * GET /admin/reports/customers/activity — días y horarios con más pedidos.
 * La fecha se interpreta en horario de Argentina.
 */
export const getCustomersActivity = async (
  query: CustomersActivityQuery,
): Promise<CustomersActivityResponse> => {
  const { replacements, nonSaleSql, periodSql } =
    await buildCustomerContext(query);

  const rows = await select<RawActivityRow>(
    `
    SELECT
      EXTRACT(DOW FROM (o.creation_date AT TIME ZONE '${BUSINESS_TIMEZONE}'))::int AS "dayOfWeek",
      EXTRACT(HOUR FROM (o.creation_date AT TIME ZONE '${BUSINESS_TIMEZONE}'))::int AS hour,
      COUNT(*)::int AS "ordersCount"
    FROM orders o
    INNER JOIN usuarios u ON u.id = o.user_id
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${nonSaleSql}
      ${periodSql}
    GROUP BY 1, 2
    `,
    replacements,
  );

  const byDay = DAY_LABELS.map((label, dayOfWeek) => ({
    dayOfWeek,
    label,
    ordersCount: rows
      .filter((row) => Number(row.dayOfWeek) === dayOfWeek)
      .reduce((sum, row) => sum + Number(row.ordersCount ?? 0), 0),
    percentage: 0,
  }));

  const byHour = HOUR_LABELS.map((label, hour) => ({
    hour,
    label,
    ordersCount: rows
      .filter((row) => Number(row.hour) === hour)
      .reduce((sum, row) => sum + Number(row.ordersCount ?? 0), 0),
    percentage: 0,
  }));

  const ordersCount = byDay.reduce((sum, row) => sum + row.ordersCount, 0);
  for (const row of byDay) row.percentage = percentage(row.ordersCount, ordersCount);
  for (const row of byHour) row.percentage = percentage(row.ordersCount, ordersCount);

  const peakDay = byDay.reduce<(typeof byDay)[number] | null>(
    (best, row) => (!best || row.ordersCount > best.ordersCount ? row : best),
    null,
  );
  const peakHour = byHour.reduce<(typeof byHour)[number] | null>(
    (best, row) => (!best || row.ordersCount > best.ordersCount ? row : best),
    null,
  );

  return {
    scope: { ordersCount },
    byDay,
    byHour,
    peakDay:
      peakDay && peakDay.ordersCount > 0
        ? {
            dayOfWeek: peakDay.dayOfWeek,
            label: peakDay.label,
            ordersCount: peakDay.ordersCount,
          }
        : null,
    peakHour:
      peakHour && peakHour.ordersCount > 0
        ? {
            hour: peakHour.hour,
            label: peakHour.label,
            ordersCount: peakHour.ordersCount,
          }
        : null,
  };
};

export interface CustomerProductPreferenceRow {
  productId: string;
  name: string;
  categoryName: string;
  unitsSold: number;
  ordersCount: number;
  revenue: number;
  unitsPercentage: number;
}

export interface CustomerCategoryPreferenceRow {
  categoryId: string | null;
  name: string;
  unitsSold: number;
  ordersCount: number;
  revenue: number;
  unitsPercentage: number;
}

export interface CustomersPreferencesResponse {
  products: CustomerProductPreferenceRow[];
  categories: CustomerCategoryPreferenceRow[];
  totals: {
    unitsSold: number;
    ordersCount: number;
  };
}

interface RawProductPreferenceRow {
  productId: string;
  name: string;
  categoryName: string;
  unitsSold: string | number | null;
  ordersCount: string | number | null;
  revenue: string | number | null;
}

interface RawCategoryPreferenceRow {
  categoryId: string | null;
  name: string;
  unitsSold: string | number | null;
  ordersCount: string | number | null;
  revenue: string | number | null;
}

interface RawPreferencesTotalsRow {
  unitsSold: string | number | null;
  ordersCount: string | number | null;
}

/**
 * GET /admin/reports/customers/preferences — productos y categorías más
 * elegidos por clientes registrados dentro del período.
 */
export const getCustomersPreferences = async (
  query: CustomersPreferencesQuery,
): Promise<CustomersPreferencesResponse> => {
  const { replacements, nonSaleSql, periodSql } =
    await buildCustomerContext(query);

  const [products, categories, totalsRows] = await Promise.all([
    select<RawProductPreferenceRow>(
      `
      SELECT
        od.product_id AS "productId",
        COALESCE(p.name, 'Producto eliminado') AS name,
        COALESCE(c.name, 'Sin categoría') AS "categoryName",
        SUM(od.quantity)::int AS "unitsSold",
        COUNT(DISTINCT o.id)::int AS "ordersCount",
        COALESCE(SUM(od.quantity * od.unit_price), 0)::numeric AS revenue
      FROM order_details od
      INNER JOIN orders o ON o.id = od.order_id
      INNER JOIN usuarios u ON u.id = o.user_id
      LEFT JOIN products p ON p.id = od.product_id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE u.role_id = :customerRoleId
        AND u.deleted_at IS NULL
        ${nonSaleSql}
        ${periodSql}
      GROUP BY od.product_id, p.name, c.name
      ORDER BY "unitsSold" DESC, name ASC
      LIMIT :limit
      `,
      { ...replacements, limit: query.limit },
    ),
    select<RawCategoryPreferenceRow>(
      `
      SELECT
        p.category_id AS "categoryId",
        COALESCE(c.name, 'Sin categoría') AS name,
        SUM(od.quantity)::int AS "unitsSold",
        COUNT(DISTINCT o.id)::int AS "ordersCount",
        COALESCE(SUM(od.quantity * od.unit_price), 0)::numeric AS revenue
      FROM order_details od
      INNER JOIN orders o ON o.id = od.order_id
      INNER JOIN usuarios u ON u.id = o.user_id
      LEFT JOIN products p ON p.id = od.product_id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE u.role_id = :customerRoleId
        AND u.deleted_at IS NULL
        ${nonSaleSql}
        ${periodSql}
      GROUP BY p.category_id, c.name
      ORDER BY "unitsSold" DESC, name ASC
      LIMIT :limit
      `,
      { ...replacements, limit: query.limit },
    ),
    select<RawPreferencesTotalsRow>(
      `
      SELECT
        COUNT(DISTINCT o.id)::int AS "ordersCount",
        COALESCE(SUM(od.quantity), 0)::int AS "unitsSold"
      FROM order_details od
      INNER JOIN orders o ON o.id = od.order_id
      INNER JOIN usuarios u ON u.id = o.user_id
      WHERE u.role_id = :customerRoleId
        AND u.deleted_at IS NULL
        ${nonSaleSql}
        ${periodSql}
      `,
      replacements,
    ),
  ]);

  const totals = totalsRows[0];
  const totalUnits = Number(totals?.unitsSold ?? 0);

  return {
    products: products.map((row) => {
      const unitsSold = Number(row.unitsSold ?? 0);
      return {
        productId: row.productId,
        name: row.name,
        categoryName: row.categoryName,
        unitsSold,
        ordersCount: Number(row.ordersCount ?? 0),
        revenue: roundMoney(Number(row.revenue ?? 0)),
        unitsPercentage: percentage(unitsSold, totalUnits),
      };
    }),
    categories: categories.map((row) => {
      const unitsSold = Number(row.unitsSold ?? 0);
      return {
        categoryId: row.categoryId,
        name: row.name,
        unitsSold,
        ordersCount: Number(row.ordersCount ?? 0),
        revenue: roundMoney(Number(row.revenue ?? 0)),
        unitsPercentage: percentage(unitsSold, totalUnits),
      };
    }),
    totals: {
      unitsSold: totalUnits,
      ordersCount: Number(totals?.ordersCount ?? 0),
    },
  };
};

export interface InactiveCustomerRow {
  userId: string;
  name: string;
  email: string;
  registeredAt: Date;
  lastOrderDate: Date | null;
  ordersCount: number;
  totalSpent: number;
  daysInactive: number;
  neverPurchased: boolean;
}

export interface InactiveCustomersResponse {
  summary: {
    inactiveCount: number;
    withHistory: number;
    neverPurchased: number;
    totalCustomers: number;
  };
  data: InactiveCustomerRow[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface RawInactiveSummaryRow {
  inactiveCount: string | number | null;
  withHistory: string | number | null;
  neverPurchased: string | number | null;
}

interface RawInactiveRow {
  userId: string;
  name: string;
  email: string;
  registeredAt: Date;
  lastOrderDate: Date | null;
  ordersCount: string | number | null;
  totalSpent: string | number | null;
  daysInactive: string | number | null;
  neverPurchased: boolean;
}

/**
 * GET /admin/reports/customers/inactive — clientes sin compras válidas hace
 * más de N días (15 por defecto). Incluye cuentas que nunca compraron.
 */
export const getInactiveCustomers = async (
  query: InactiveCustomersQuery,
): Promise<InactiveCustomersResponse> => {
  const { replacements, nonSaleSql } = await buildCustomerContext(query);
  const now = new Date();
  const cutoff = new Date(now.getTime() - query.days * 24 * 60 * 60 * 1000);
  const page = query.page;
  const limit = query.limit;
  const userBranchSql = query.branchId ? 'AND u.branch_id = :branchId' : '';

  const commonReplacements = {
    ...replacements,
    cutoff,
    now,
  };

  const [summary] = await select<RawInactiveSummaryRow>(
    `
    WITH last_valid AS (
      SELECT
        o.user_id,
        MAX(o.creation_date) AS last_order_date
      FROM orders o
      INNER JOIN usuarios u ON u.id = o.user_id
      WHERE u.role_id = :customerRoleId
        AND u.deleted_at IS NULL
        ${nonSaleSql}
      GROUP BY o.user_id
    )
    SELECT
      COUNT(*)::int AS "inactiveCount",
      COUNT(*) FILTER (WHERE l.last_order_date IS NOT NULL)::int AS "withHistory",
      COUNT(*) FILTER (WHERE l.last_order_date IS NULL)::int AS "neverPurchased"
    FROM usuarios u
    LEFT JOIN last_valid l ON l.user_id = u.id
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${userBranchSql}
      AND COALESCE(l.last_order_date, u."createdAt") < CAST(:cutoff AS timestamptz)
    `,
    commonReplacements,
  );

  const [totalCustomers] = await select<RawInactiveSummaryRow>(
    `
    SELECT COUNT(*)::int AS "inactiveCount"
    FROM usuarios u
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${userBranchSql}
    `,
    replacements,
  );

  const rows = await select<RawInactiveRow>(
    `
    WITH last_valid AS (
      SELECT
        o.user_id,
        MAX(o.creation_date) AS last_order_date,
        COUNT(*)::int AS orders_count,
        COALESCE(SUM(o.total), 0)::numeric AS total_spent
      FROM orders o
      INNER JOIN usuarios u ON u.id = o.user_id
      WHERE u.role_id = :customerRoleId
        AND u.deleted_at IS NULL
        ${nonSaleSql}
      GROUP BY o.user_id
    )
    SELECT
      u.id AS "userId",
      CONCAT(u.first_name, ' ', u.last_name) AS name,
      u.email,
      u."createdAt" AS "registeredAt",
      l.last_order_date AS "lastOrderDate",
      COALESCE(l.orders_count, 0)::int AS "ordersCount",
      COALESCE(l.total_spent, 0)::numeric AS "totalSpent",
      FLOOR(
        EXTRACT(EPOCH FROM (CAST(:now AS timestamptz) - COALESCE(l.last_order_date, u."createdAt"))) / 86400
      )::int AS "daysInactive",
      (l.last_order_date IS NULL) AS "neverPurchased"
    FROM usuarios u
    LEFT JOIN last_valid l ON l.user_id = u.id
    WHERE u.role_id = :customerRoleId
      AND u.deleted_at IS NULL
      ${userBranchSql}
      AND COALESCE(l.last_order_date, u."createdAt") < CAST(:cutoff AS timestamptz)
    ORDER BY "daysInactive" DESC, name ASC
    LIMIT :limit OFFSET :offset
    `,
    {
      ...commonReplacements,
      limit,
      offset: (page - 1) * limit,
    },
  );

  const data: InactiveCustomerRow[] = rows.map((row) => ({
    userId: row.userId,
    name: row.name,
    email: row.email,
    registeredAt: row.registeredAt,
    lastOrderDate: row.lastOrderDate,
    ordersCount: Number(row.ordersCount ?? 0),
    totalSpent: roundMoney(Number(row.totalSpent ?? 0)),
    daysInactive: Number(row.daysInactive ?? 0),
    neverPurchased: row.neverPurchased,
  }));

  const inactiveCount = Number(summary?.inactiveCount ?? 0);

  return {
    summary: {
      inactiveCount,
      withHistory: Number(summary?.withHistory ?? 0),
      neverPurchased: Number(summary?.neverPurchased ?? 0),
      totalCustomers: Number(totalCustomers?.inactiveCount ?? 0),
    },
    ...buildPaginatedResponse(data, page, limit, inactiveCount),
  };
};
