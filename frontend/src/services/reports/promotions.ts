import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import type {
  PromotionsLeastUsedQuery,
  PromotionsMoreUsedQuery,
  PromotionsMoreUsedResponse,
  PromotionsTopRevenueQuery,
  PromotionsTopRevenueResponse,
  PromotionSalesImpactQuery,
  PromotionSalesImpactResponse,
} from '../../types/report';

export function usePromotionsMoreUsed(params: PromotionsMoreUsedQuery = {}) {
  return useQuery({
    queryKey: ['reports', 'promotions', 'more-used', params],
    queryFn: () =>
      api
        .get<PromotionsMoreUsedResponse>('/admin/reports/promotions/more-used', { params })
        .then((response) => response.data),
  });
}

export function usePromotionsLeastUsed(params: PromotionsLeastUsedQuery = {}) {
  return useQuery({
    queryKey: ['reports', 'promotions', 'least-used', params],
    queryFn: () =>
      api
        .get<PromotionsMoreUsedResponse>('/admin/reports/promotions/least-used', { params })
        .then((response) => response.data),
  });
}

export function usePromotionsTopRevenue(params: PromotionsTopRevenueQuery = {}) {
  return useQuery({
    queryKey: ['reports', 'promotions', 'top-revenue', params],
    queryFn: () =>
      api
        .get<PromotionsTopRevenueResponse>('/admin/reports/promotions/top-revenue', { params })
        .then((response) => response.data),
  });
}

export function usePromotionsSalesImpact(params: PromotionSalesImpactQuery = {}) {
  return useQuery({
    queryKey: ['reports', 'promotions', 'sales-impact', params],
    queryFn: () =>
      api
        .get<PromotionSalesImpactResponse>('/admin/reports/promotions/sales-impact', { params })
        .then((response) => response.data),
  });
}
