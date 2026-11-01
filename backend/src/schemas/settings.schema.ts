import { z } from 'zod';

export const updateSettingsSchema = z.object({
  deliveryBaseCost: z.coerce.number().min(0, 'El costo base de envío no puede ser negativo').optional(),
  freeDeliveryThreshold: z.coerce.number().min(0, 'El umbral de envío gratis no puede ser negativo').nullable().optional(),
  minOrderAmount: z.coerce.number().min(0, 'El monto mínimo de compra no puede ser negativo').optional(),
  maxOrderAmount: z.coerce.number().min(1, 'El monto máximo de compra debe ser al menos 1').optional(),
  maxItemsPerOrder: z.coerce.number().int().min(1, 'El máximo de ítems debe ser al menos 1').max(500, 'Máximo 500 ítems').optional(),
  maxCoverageKm: z.coerce.number().min(0.5, 'El radio de cobertura debe ser al menos 0.5 km').max(100, 'Máximo 100 km').optional(),
  basePrepTimeMinutes: z.coerce.number().int().min(5, 'El tiempo base debe ser al menos 5 min').max(240, 'Máximo 240 min').optional(),
  storePaused: z.boolean().optional(),
  storePausedMessage: z.string().trim().min(3, 'El mensaje debe tener al menos 3 caracteres').max(255).optional(),
  promotionStrategy: z.enum(['BEST_BENEFIT', 'STACKABLE']).optional(),
  maxOrderDiscountPercent: z.coerce.number().int().min(0, 'Mínimo 0%').max(100, 'Máximo 100%').optional(),
  birthdayDiscountEnabled: z.boolean().optional(),
  birthdayDiscountType: z.enum(['percentage', 'fixed']).optional(),
  birthdayDiscountValue: z.coerce.number().min(0, 'El valor del descuento no puede ser negativo').optional(),
  birthdayValidityDays: z.coerce.number().int().min(0, 'Mínimo 0 días').max(30, 'Máximo 30 días').optional(),
}).refine((data) => {
  if (data.minOrderAmount !== undefined && data.maxOrderAmount !== undefined) {
    return data.minOrderAmount <= data.maxOrderAmount;
  }
  return true;
}, {
  message: 'El monto mínimo de compra no puede ser mayor al monto máximo',
  path: ['minOrderAmount'],
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

export interface SystemSettingsData {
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
