import { z } from 'zod';

const ingredientFields = {
  name: z.string().trim().min(1).max(120),
  unit: z.string().trim().min(1).max(20),
  isActive: z.boolean(),
  minStockAlertDefault: z.number().int().min(0),
};

export const createIngredientSchema = z.object({
  ...ingredientFields,
  unit: z.string().trim().min(1).max(20).optional().default('unidad'),
  isActive: z.boolean().optional().default(true),
  minStockAlertDefault: z.number().int().min(0).optional().default(5),
  /**
   * Sucursales donde el ingrediente está disponible. Si se omite, se asigna a
   * todas las sucursales existentes (comportamiento histórico).
   */
  branchIds: z.array(z.string().uuid()).optional(),
});

export const updateIngredientSchema = z
  .object({
    ...ingredientFields,
    branchIds: z.array(z.string().uuid()).optional(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo a actualizar.',
  });

export const ingredientParamsSchema = z.object({
  id: z.string().uuid(),
});

export const ingredientQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(200).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export type CreateIngredientInput = z.infer<typeof createIngredientSchema>;
export type UpdateIngredientInput = z.infer<typeof updateIngredientSchema>;
export type IngredientQuery = z.infer<typeof ingredientQuerySchema>;
