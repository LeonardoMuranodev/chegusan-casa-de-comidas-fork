import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import type { Paginated } from "../../types/user";
import type {
  AttendedOrderDto,
  BranchProductDto,
  BranchSalesDto,
  BranchSalesTotals,
} from "../../types/report";
import type { ReportPeriod } from "../../components/admin/dashboard/shared/PeriodSelector";

const BASE_PATH = "/admin/reports/branches";

export interface BranchReportPeriod {
  period?: ReportPeriod;
  month?: string;
  week?: number;
}

function periodParams({ period, month, week }: BranchReportPeriod) {
  return {
    ...(period ? { period } : {}),
    ...(period && period !== "day" && month ? { month } : {}),
    ...(period === "week" && week ? { week } : {}),
  };
}

export function useBranchSales(query: BranchReportPeriod = {}) {
  const { period, month, week } = query;
  return useQuery({
    queryKey: ["reports", "branches", "sales", period, month, week],
    queryFn: () =>
      api
        .get<{ data: BranchSalesDto[]; totals: BranchSalesTotals }>(`${BASE_PATH}/sales`, {
          params: periodParams(query),
        })
        .then((response) => response.data),
  });
}

export interface BranchProductsQuery extends BranchReportPeriod {
  branchId?: string;
  page?: number;
  limit?: number;
}

export function useBranchProducts(query: BranchProductsQuery = {}) {
  const { branchId, page = 1, limit = 8, period, month, week } = query;
  return useQuery({
    queryKey: ["reports", "branches", "products", branchId ?? "all", page, limit, period, month, week],
    queryFn: () =>
      api
        .get<Paginated<BranchProductDto>>(`${BASE_PATH}/products`, {
          params: { page, limit, ...(branchId ? { branchId } : {}), ...periodParams(query) },
        })
        .then((response) => response.data),
  });
}

export function useAttendedOrders(query: BranchReportPeriod = {}) {
  const { period, month, week } = query;
  return useQuery({
    queryKey: ["reports", "branches", "attended", period, month, week],
    queryFn: () =>
      api
        .get<{ data: AttendedOrderDto[]; total: number }>(`${BASE_PATH}/orders-attended`, {
          params: periodParams(query),
        })
        .then((response) => response.data),
  });
}
