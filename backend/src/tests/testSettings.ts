import { SystemSetting } from '../models';

export const createTestSettings = (overrides: Record<string, unknown> = {}) =>
  SystemSetting.create({
    id: 1,
    deliveryBaseCost: 0,
    freeDeliveryThreshold: 25000,
    minOrderAmount: 0,
    maxOrderAmount: 10_000_000,
    maxItemsPerOrder: 10_000,
    maxCoverageKm: 100,
    basePrepTimeMinutes: 0,
    storePaused: false,
    storePausedMessage: 'En este momento no estamos tomando pedidos.',
    promotionStrategy: 'BEST_BENEFIT',
    maxOrderDiscountPercent: 50,
    birthdayDiscountEnabled: true,
    birthdayDiscountType: 'percentage',
    birthdayDiscountValue: 20,
    birthdayValidityDays: 3,
    ...overrides,
  });
