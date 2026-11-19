import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import type { ReportPeriod } from "../../components/admin/dashboard/shared/PeriodSelector";

const BASE_PATH = "/admin/reports/orders";

export interface OrdersByBranchQuery {
  period?: ReportPeriod;
  month?: string;
  week?: number;
  branchId?: string;
}

export interface OrdersByBranchDto {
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
  data: OrdersByBranchDto[];
  totals: OrdersByBranchTotals;
}

export interface OrdersByStatusQuery {
  period?: ReportPeriod;
  month?: string;
  week?: number;
}

export interface OrdersByStatusDto {
  status: string;
  count: number;
  percentage: number;
}

export interface OrdersByStatusResponse {
  data: OrdersByStatusDto[];
  totals: {
    ordersCount: number;
  };
}

export interface OrdersByDayQuery {
  period?: ReportPeriod;
  month?: string;
  week?: number;
  branchId?: string;
}

export interface OrdersByDayDto {
  date: string;
  ordersCount: number;
}

export interface OrdersByDayResponse {
  data: OrdersByDayDto[];
  totals: {
    ordersCount: number;
    days: number;
  };
}

export interface AvgDeliveryTimeQuery {
  period?: ReportPeriod;
  month?: string;
  week?: number;
  branchId?: string;
}

export interface AvgDeliveryTimeDto {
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

export interface OrderStatusTimesQuery {
  period?: ReportPeriod;
  month?: string;
  week?: number;
  branchId?: string;
}

export interface CancelledOrdersQuery {
  period?: ReportPeriod;
  month?: string;
  week?: number;
  page?: number;
  limit?: number;
  branchId?: string;
}

export interface CancelledOrdersDto {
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
  data: CancelledOrdersDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  totals: CancelledOrdersTotals;
}

function periodParams({
  period,
  month,
  week,
}: {
  period?: ReportPeriod;
  month?: string;
  week?: number;
}) {
  return {
    ...(period ? { period } : {}),
    ...(period && period !== "day" && month ? { month } : {}),
    ...(period === "week" && week ? { week } : {}),
  };
}

export function useOrdersByBranch(query: OrdersByBranchQuery = {}) {
  const { period, month, week, branchId } = query;
  return useQuery({
    queryKey: ["reports", "orders", "by-branch", period, month, week, branchId],
    queryFn: () =>
      api
        .get<OrdersByBranchResponse>(`${BASE_PATH}/by-branch`, {
          params: { ...periodParams(query), ...(branchId ? { branchId } : {}) },
        })
        .then((response) => response.data),
  });
}

export function useOrdersByStatus(query: OrdersByStatusQuery = {}) {
  const { period, month, week } = query;
  return useQuery({
    queryKey: ["reports", "orders", "by-status", period, month, week],
    queryFn: () =>
      api
        .get<OrdersByStatusResponse>(`${BASE_PATH}/by-status`, {
          params: periodParams(query),
        })
        .then((response) => response.data),
  });
}

export function useOrdersByDay(query: OrdersByDayQuery = {}) {
  const { period, month, week, branchId } = query;
  return useQuery({
    queryKey: ["reports", "orders", "by-day", period, month, week, branchId],
    queryFn: () =>
      api
        .get<OrdersByDayResponse>(`${BASE_PATH}/by-day`, {
          params: { ...periodParams(query), ...(branchId ? { branchId } : {}) },
        })
        .then((response) => response.data),
  });
}

export function useAvgDeliveryTime(query: AvgDeliveryTimeQuery = {}) {
  const { period, month, week, branchId } = query;
  return useQuery({
    queryKey: ["reports", "orders", "avg-delivery-time", period, month, week, branchId],
    queryFn: () =>
      api
        .get<AvgDeliveryTimeDto>(`${BASE_PATH}/avg-delivery-time`, {
          params: { ...periodParams(query), ...(branchId ? { branchId } : {}) },
        })
        .then((response) => response.data),
  });
}

export function useOrderStatusTimes(query: OrderStatusTimesQuery = {}) {
  const { period, month, week, branchId } = query;
  return useQuery({
    queryKey: ["reports", "orders", "status-times", period, month, week, branchId],
    queryFn: () =>
      api
        .get<OrderStatusTimesResponse>(`${BASE_PATH}/status-times`, {
          params: { ...periodParams(query), ...(branchId ? { branchId } : {}) },
        })
        .then((response) => response.data),
  });
}

export function useCancelledOrders(query: CancelledOrdersQuery = {}) {
  const { period, month, week, page = 1, limit = 20, branchId } = query;
  return useQuery({
    queryKey: ["reports", "orders", "cancelled", period, month, week, page, limit, branchId],
    queryFn: () =>
      api
        .get<CancelledOrdersResponse>(`${BASE_PATH}/cancelled`, {
          params: { page, limit, ...periodParams(query), ...(branchId ? { branchId } : {}) },
        })
        .then((response) => response.data),
  });
}