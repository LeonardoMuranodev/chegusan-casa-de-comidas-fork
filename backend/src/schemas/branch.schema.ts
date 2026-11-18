import { validateSchedulesNoOverlap } from '../utils/schedule';
import { z } from 'zod';

const uuidMessage = 'Debe ser un identificador (UUID) válido.';
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const scheduleItemSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  openingTime: z.string().regex(timeRegex, 'Formato HH:mm inválido (ej. 10:00)'),
  closingTime: z.string().regex(timeRegex, 'Formato HH:mm inválido (ej. 23:00)'),
});

const schedulesArraySchema = z
  .array(scheduleItemSchema)
  .min(1, 'Debe tener al menos 1 horario')
  .superRefine((items, ctx) => {
    const res = validateSchedulesNoOverlap(items);
    if (!res.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: res.error || 'Horarios inválidos o superpuestos',
      });
    }
  });

export const createBranchSchema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(120, 'Máximo 120 caracteres'),
  street: z.string().trim().min(3, 'Mínimo 3 caracteres').max(150, 'Máximo 150 caracteres'),
  number: z.string().trim().min(1, 'Mínimo 1 carácter').max(20, 'Máximo 20 caracteres'),
  city: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{6,30}$/, 'Teléfono 6-30 caracteres (números, +, -, espacio)'),
  imageUrl: z.string().trim().url('URL inválida').max(500, 'Máximo 500 caracteres'),
  latitude: z.coerce
    .number()
    .min(-90, 'Latitud -90..90')
    .max(90, 'Latitud -90..90')
    .optional()
    .nullable(),
  longitude: z.coerce
    .number()
    .min(-180, 'Longitud -180..180')
    .max(180, 'Longitud -180..180')
    .optional()
    .nullable(),
  isActive: z.boolean().optional().default(true),
  regionalAdminId: z.string().uuid(uuidMessage).nullable().optional(),
  schedules: schedulesArraySchema,
});

export const updateBranchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  street: z.string().trim().min(3).max(150).optional(),
  number: z.string().trim().min(1).max(20).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{6,30}$/, 'Teléfono 6-30')
    .optional(),
  imageUrl: z.string().trim().url('URL inválida').max(500).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  isActive: z.boolean().optional(),
  regionalAdminId: z.string().uuid(uuidMessage).nullable().optional(),
  schedules: schedulesArraySchema.optional(),
});

export const branchParamsSchema = z.object({
  id: z.string().uuid(uuidMessage),
});

export const branchQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  withoutRegionalAdmin: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  search: z.string().trim().max(200).optional(),
});

export const setBranchStatusSchema = z.object({
  isActive: z.boolean(),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;
export type BranchParamsInput = z.infer<typeof branchParamsSchema>;
export type ListBranchesQuery = z.infer<typeof branchQuerySchema>;
export type SetBranchStatusInput = z.infer<typeof setBranchStatusSchema>;
