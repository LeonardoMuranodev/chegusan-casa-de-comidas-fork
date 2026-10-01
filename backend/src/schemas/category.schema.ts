import { z } from 'zod';

const uuidMessage = 'Debe ser un identificador (UUID) válido.';

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(120, 'Máximo 120 caracteres'),
  imageUrl: z.string().trim().url('URL inválida').max(500, 'Máximo 500 caracteres'),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const categoryParamsSchema = z.object({
  id: z.string().uuid(uuidMessage),
});

export const categoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  search: z.string().trim().max(200).optional(),
  deleted: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export const setCategoryStatusSchema = z.object({
  isActive: z.boolean(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryParamsInput = z.infer<typeof categoryParamsSchema>;
export type ListCategoriesQuery = z.infer<typeof categoryQuerySchema>;
export type SetCategoryStatusInput = z.infer<typeof setCategoryStatusSchema>;
