import { z } from 'zod';

export const PROMOTION_TYPES = ['two_for_one', 'off_15', 'happy_hour', 'combo'] as const;
export type PromotionType = (typeof PROMOTION_TYPES)[number];

export const PROMOTION_TYPE_DISCOUNT: Record<PromotionType, number | null> = {
  two_for_one: null,
  off_15: 15,
  happy_hour: 50,
  combo: 20,
};

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const imageUrlValidation = z
  .string()
  .trim()
  .url('URL inválida')
  .max(500, 'Máximo 500 caracteres')
  .optional()
  .nullable();

const promotionFields = {
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(150, 'El nombre no puede superar los 150 caracteres.'),
  type: z.enum(PROMOTION_TYPES, {
    errorMap: () => ({ message: 'Tipo de promoción inválido.' }),
  }),
  description: z.string().max(5000).optional().nullable(),
  discountPercent: z.number().int().min(1, 'El descuento debe ser mayor a 0.').max(100, 'El descuento no puede superar 100.').optional().nullable(),
  validDays: z
    .array(z.number().int().min(0, 'Día inválido.').max(6, 'Día inválido.'))
    .min(1, 'Selecciona al menos un día.')
    .refine((days) => new Set(days).size === days.length, 'No repitas días.'),
  startTime: z.string().regex(TIME_REGEX, 'Formato de hora inválido (HH:mm).'),
  endTime: z.string().regex(TIME_REGEX, 'Formato de hora inválido (HH:mm).'),
  imageUrl: imageUrlValidation,
  isActive: z.boolean().optional().default(true),
  branchId: z
    .string()
    .uuid('Debe ser un identificador (UUID) válido.')
    .optional()
    .nullable(),
};

export const createPromotionSchema = z
  .object({
    ...promotionFields,
    productIds: z.array(z.string().uuid('Debe ser un identificador (UUID) válido.')).min(1, 'Selecciona al menos un producto.'),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'El horario de fin debe ser posterior al de inicio.',
    path: ['endTime'],
  });

export const updatePromotionSchema = z
  .object({
    ...promotionFields,
    productIds: z.array(z.string().uuid()).min(1, 'Selecciona al menos un producto.').optional(),
  })
  .partial()
  .refine(
    (data) => {
      if (data.startTime && data.endTime) return data.endTime > data.startTime;
      return true;
    },
    { message: 'El horario de fin debe ser posterior al de inicio.', path: ['endTime'] },
  );

export const promotionParamsSchema = z.object({
  id: z.string().uuid('Debe ser un identificador (UUID) válido.'),
});

export const promotionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  isActive: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(200).optional(),
  branchId: z.string().uuid('Debe ser un identificador (UUID) válido.').optional(),
});

export const promotionProductOptionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(100),
  search: z.string().trim().max(200).optional(),
  branchId: z.string().uuid('Debe ser un identificador (UUID) válido.').optional(),
});

export type CreatePromotionInput = z.infer<typeof createPromotionSchema>;
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;
export type PromotionParamsInput = z.infer<typeof promotionParamsSchema>;
export type ListPromotionsQuery = z.infer<typeof promotionQuerySchema>;
export type PromotionProductOptionsQuery = z.infer<typeof promotionProductOptionsQuerySchema>;