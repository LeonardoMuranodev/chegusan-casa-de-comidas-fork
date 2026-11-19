import { z } from 'zod';

export const createCouponSchema = z
  .object({
    code: z
      .string({ required_error: 'El código es requerido.' })
      .trim()
      .min(3, 'El código debe tener al menos 3 caracteres.')
      .max(50, 'El código no puede superar los 50 caracteres.')
      .regex(/^[A-Za-z0-9_-]+$/, 'El código solo puede contener letras, números, guiones y guiones bajos.')
      .transform((val) => val.toUpperCase()),
    description: z.string().trim().max(255).optional().nullable(),
    branchId: z.string().uuid('La sucursal debe ser un uuid válido.').optional().nullable(),
    discountType: z.enum(['percentage', 'fixed'], {
      required_error: 'El tipo de descuento es requerido (percentage o fixed).',
    }),
    discountValue: z.coerce
      .number({ required_error: 'El valor del descuento es requerido.' })
      .positive('El valor del descuento debe ser mayor a 0.'),
    minOrderAmount: z.coerce.number().min(0, 'El monto mínimo no puede ser negativo.').default(0),
    maxUsesGlobal: z.coerce.number().int().positive('El límite global debe ser un número entero positivo.').optional().nullable(),
    maxUsesPerUser: z.coerce.number().int().min(1, 'El límite por usuario debe ser al menos 1.').default(1),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD).').optional().nullable(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD).').optional().nullable(),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => {
      if (data.discountType === 'percentage' && data.discountValue > 100) {
        return false;
      }
      return true;
    },
    {
      message: 'Un descuento porcentual no puede superar el 100%.',
      path: ['discountValue'],
    },
  )
  .refine(
    (data) => {
      const todayStr = new Date().toISOString().split('T')[0];
      if (data.startDate && data.startDate < todayStr) {
        return false;
      }
      return true;
    },
    {
      message: 'La fecha de inicio no puede ser anterior a la fecha de hoy.',
      path: ['startDate'],
    },
  )
  .refine(
    (data) => {
      if (data.startDate && data.endDate && data.endDate < data.startDate) {
        return false;
      }
      return true;
    },
    {
      message: 'La fecha de expiración no puede ser anterior a la fecha de inicio.',
      path: ['endDate'],
    },
  );

export const updateCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, 'El código debe tener al menos 3 caracteres.')
      .max(50, 'El código no puede superar los 50 caracteres.')
      .regex(/^[A-Za-z0-9_-]+$/, 'El código solo puede contener letras, números, guiones y guiones bajos.')
      .transform((val) => val.toUpperCase())
      .optional(),
    description: z.string().trim().max(255).optional().nullable(),
    branchId: z.string().uuid('La sucursal debe ser un uuid válido.').optional().nullable(),
    discountType: z.enum(['percentage', 'fixed']).optional(),
    discountValue: z.coerce.number().positive('El valor del descuento debe ser mayor a 0.').optional(),
    minOrderAmount: z.coerce.number().min(0, 'El monto mínimo no puede ser negativo.').optional(),
    maxUsesGlobal: z.coerce.number().int().positive('El límite global debe ser positivo.').optional().nullable(),
    maxUsesPerUser: z.coerce.number().int().min(1, 'El límite por usuario debe ser al menos 1.').optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD).').optional().nullable(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD).').optional().nullable(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.discountType === 'percentage' && data.discountValue !== undefined && data.discountValue > 100) {
        return false;
      }
      return true;
    },
    {
      message: 'Un descuento porcentual no puede superar el 100%.',
      path: ['discountValue'],
    },
  );

export const validateCouponSchema = z.object({
  code: z
    .string({ required_error: 'El código es requerido.' })
    .trim()
    .min(1, 'El código no puede estar vacío.')
    .transform((val) => val.toUpperCase()),
  subtotal: z.coerce.number().min(0, 'El subtotal no puede ser negativo.'),
  branchId: z.string().uuid('La sucursal debe ser un uuid válido.').optional(),
});

export const couponQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  isActive: z.string().optional(),
  branchId: z.string().uuid('La sucursal debe ser un uuid válido.').optional(),
});

export const couponParamsSchema = z.object({
  id: z.string().uuid('ID de cupón inválido.'),
});

export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;
export type CouponQuery = z.infer<typeof couponQuerySchema>;
