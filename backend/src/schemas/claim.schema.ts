import { z } from 'zod';

export const CLAIM_TYPES = [
  'PEDIDO_DEMORADO',
  'PRODUCTO_ERRONEO',
  'CALIDAD_ALIMENTOS',
  'ATENCION_AL_CLIENTE',
  'PROBLEMA_PAGO',
  'SUGERENCIA',
  'OTRO',
] as const;

export const CLAIM_STATUSES = [
  'PENDIENTE',
  'EN_REVISION',
  'RESUELTO',
  'DESESTIMADO',
] as const;

export const createClaimSchema = z.object({
  type: z.enum(CLAIM_TYPES, {
    errorMap: () => ({ message: 'Selecciona un tipo de reclamo válido.' }),
  }),
  subject: z
    .string()
    .trim()
    .min(3, { message: 'El asunto debe tener al menos 3 caracteres.' })
    .max(200, { message: 'El asunto no puede superar los 200 caracteres.' }),
  description: z
    .string()
    .trim()
    .min(10, { message: 'La descripción debe tener al menos 10 caracteres explicativos.' })
    .max(3000, { message: 'La descripción no puede superar los 3000 caracteres.' }),
  orderNumber: z.string().trim().max(50).optional().nullable(),
  guestName: z.string().trim().min(2, { message: 'El nombre debe tener al menos 2 caracteres.' }).optional().nullable(),
  guestEmail: z.string().trim().email({ message: 'Ingresa un email válido de contacto.' }).optional().nullable(),
  guestPhone: z.string().trim().max(50).optional().nullable(),
});

export const updateClaimStatusSchema = z.object({
  status: z.enum(CLAIM_STATUSES, {
    errorMap: () => ({ message: 'El estado especificado no es válido.' }),
  }),
  adminNotes: z.string().trim().max(3000).optional().nullable(),
});

export const claimQuerySchema = z.object({
  status: z.string().optional(),
  type: z.string().optional(),
  search: z.string().optional(),
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
  limit: z.coerce.number().min(1).max(100).optional().default(20),
  offset: z.coerce.number().min(0).optional().default(0),
});
