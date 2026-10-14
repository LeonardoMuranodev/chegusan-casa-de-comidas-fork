import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import type {
  PromotionsMoreUsedQuery,
  PromotionsMoreUsedResponse,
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

export function usePromotionsSalesImpact(params: PromotionSalesImpactQuery = {}) {
  return useQuery({
    queryKey: ['reports', 'promotions', 'sales-impact', params],
    queryFn: () =>
      api
        .get<PromotionSalesImpactResponse>('/admin/reports/promotions/sales-impact', { params })
        .then((response) => response.data),
    enabled: Object.keys(params).length > 0,
  });
}