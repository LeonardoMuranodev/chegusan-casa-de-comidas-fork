import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

export interface PublicSettings {
  deliveryBaseCost: number;
  freeDeliveryThreshold: number | null;
  minOrderAmount: number;
  maxOrderAmount: number;
  maxItemsPerOrder: number;
  maxCoverageKm: number;
  basePrepTimeMinutes: number;
  storePaused: boolean;
  storePausedMessage: string;
  promotionStrategy: 'BEST_BENEFIT' | 'STACKABLE';
  maxOrderDiscountPercent: number;
  birthdayDiscountEnabled: boolean;
  birthdayDiscountType: 'percentage' | 'fixed';
  birthdayDiscountValue: number;
  birthdayValidityDays: number;
}

export interface AdminSettings extends PublicSettings {
  maxOrderDiscountPercent: number;
}

export type UpdateSettingsPayload = Partial<AdminSettings>;

export function useSettings() {
  return useQuery({
    queryKey: ['settings', 'public'],
    queryFn: () =>
      api.get<{ data: PublicSettings }>('/settings').then((res) => res.data.data),
    staleTime: 1000 * 60 * 5, // 5 min de caché (se invalida reactivamente por WebSocket)
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: ['settings', 'admin'],
    queryFn: () =>
      api.get<{ data: AdminSettings }>('/admin/settings').then((res) => res.data.data),
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSettingsPayload) =>
      api.put<{ data: AdminSettings }>('/admin/settings', payload).then((res) => res.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
    },
  });
}

export interface BirthdayStatus {
  enabled: boolean;
  isBirthday: boolean;
  alreadyUsed: boolean;
  isEligible: boolean;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validityDays: number;
}

export function useBirthdayStatus(userId?: string | null) {
  return useQuery({
    queryKey: ['birthday-status', userId ?? 'current'],
    queryFn: () =>
      api.get<{ data: BirthdayStatus }>('/settings/birthday-status').then((res) => res.data.data),
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
