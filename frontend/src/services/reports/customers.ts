import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import type { ReportPeriod } from "../../components/admin/dashboard/shared/PeriodSelector";

const BASE_PATH = "/admin/reports/customers";

export interface CustomerReportPeriod {
  period?: ReportPeriod;
  month?: string;
  week?: number;
}

function periodParams({ period, month, week }: CustomerReportPeriod) {
  return {
    ...(period ? { period } : {}),
    ...(period && period !== "day" && month ? { month } : {}),
    ...(period === "week" && week ? { week } : {}),
  };
}

export interface CustomersOverviewResponse {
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

export function useCustomersOverview(query: CustomerReportPeriod = {}) {
  const { period, month, week } = query;
  return useQuery({
    queryKey: ["reports", "customers", "overview", period, month, week],
    queryFn: () =>
      api
        .get<CustomersOverviewResponse>(`${BASE_PATH}/overview`, {
          params: periodParams(query),
        })
        .then((response) => response.data),
  });
}

export interface TopCustomerDto {
  rank: number;
  userId: string;
  name: string;
  email: string;
  ordersCount: number;
  totalSpent: number;
  averageTicket: number;
  lastOrderDate: string;
}

export interface TopCustomersResponse {
  data: TopCustomerDto[];
  totals: {
    customersCount: number;
    revenue: number;
  };
}

export interface TopCustomersQuery {
  limit?: 10 | 20;
}

export function useTopCustomers(query: TopCustomersQuery = {}) {
  const { limit = 10 } = query;
  return useQuery({
    queryKey: ["reports", "customers", "top", limit],
    queryFn: () =>
      api
        .get<TopCustomersResponse>(`${BASE_PATH}/top`, {
          params: { limit },
        })
        .then((response) => response.data),
  });
}

export interface CustomerActivityDayDto {
  dayOfWeek: number;
  label: string;
  ordersCount: number;
  percentage: number;
}

export interface CustomerActivityHourDto {
  hour: number;
  label: string;
  ordersCount: number;
  percentage: number;
}

export interface CustomersActivityResponse {
  scope: {
    ordersCount: number;
  };
  byDay: CustomerActivityDayDto[];
  byHour: CustomerActivityHourDto[];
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

export function useCustomersActivity(query: CustomerReportPeriod = {}) {
  const { period, month, week } = query;
  return useQuery({
    queryKey: ["reports", "customers", "activity", period, month, week],
    queryFn: () =>
      api
        .get<CustomersActivityResponse>(`${BASE_PATH}/activity`, {
          params: periodParams(query),
        })
        .then((response) => response.data),
  });
}

export interface CustomerProductPreferenceDto {
  productId: string;
  name: string;
  categoryName: string;
  unitsSold: number;
  ordersCount: number;
  revenue: number;
  unitsPercentage: number;
}

export interface CustomerCategoryPreferenceDto {
  categoryId: string | null;
  name: string;
  unitsSold: number;
  ordersCount: number;
  revenue: number;
  unitsPercentage: number;
}

export interface CustomersPreferencesResponse {
  products: CustomerProductPreferenceDto[];
  categories: CustomerCategoryPreferenceDto[];
  totals: {
    unitsSold: number;
    ordersCount: number;
  };
}

export interface CustomersPreferencesQuery extends CustomerReportPeriod {
  limit?: number;
}

export function useCustomersPreferences(
  query: CustomersPreferencesQuery = {},
) {
  const { period, month, week, limit = 10 } = query;
  return useQuery({
    queryKey: [
      "reports",
      "customers",
      "preferences",
      period,
      month,
      week,
      limit,
    ],
    queryFn: () =>
      api
        .get<CustomersPreferencesResponse>(`${BASE_PATH}/preferences`, {
          params: { ...periodParams(query), limit },
        })
        .then((response) => response.data),
  });
}

export interface InactiveCustomerDto {
  userId: string;
  name: string;
  email: string;
  registeredAt: string;
  lastOrderDate: string | null;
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
  data: InactiveCustomerDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface InactiveCustomersQuery {
  days?: number;
  page?: number;
  limit?: number;
}

export function useInactiveCustomers(query: InactiveCustomersQuery = {}) {
  const { days = 15, page = 1, limit = 10 } = query;
  return useQuery({
    queryKey: ["reports", "customers", "inactive", days, page, limit],
    queryFn: () =>
      api
        .get<InactiveCustomersResponse>(`${BASE_PATH}/inactive`, {
          params: { days, page, limit },
        })
        .then((response) => response.data),
  });
}
