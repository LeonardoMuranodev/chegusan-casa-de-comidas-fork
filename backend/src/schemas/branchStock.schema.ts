import { z } from 'zod';

const stockFilters = {
  /** Filtrar solo items con stock <= min_stock_alert (alerta o agotado) */
  lowStock: z.enum(['true', 'false']).optional(),
  /** Filtrar solo items con stock === 0 */
  outOfStock: z.enum(['true', 'false']).optional(),
  /** Filtrar solo items con stock > min_stock_alert */
  optimalStock: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(200).optional(),
};

export const branchStockQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  categoryId: z.string().uuid().optional(),
  ...stockFilters,
});

export const updateBranchStockSchema = z
  .object({
    stock: z.number().int().min(0).optional(),
    minStockAlert: z.number().int().min(0).optional(),
    isAvailable: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.stock !== undefined ||
      data.minStockAlert !== undefined ||
      data.isAvailable !== undefined,
    {
      message:
        'Debes enviar al menos un campo a actualizar (stock, minStockAlert, isAvailable).',
    },
  );

export const branchProductParamsSchema = z.object({
  branchId: z.string().uuid(),
  productId: z.string().uuid(),
});

export const branchIngredientQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  ...stockFilters,
});

export const updateBranchIngredientSchema = z
  .object({
    stock: z.number().int().min(0).optional(),
    minStockAlert: z.number().int().min(0).optional(),
    isAvailable: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.stock !== undefined ||
      data.minStockAlert !== undefined ||
      data.isAvailable !== undefined,
    {
      message:
        'Debes enviar al menos un campo a actualizar (stock, minStockAlert, isAvailable).',
    },
  );

export const branchIngredientParamsSchema = z.object({
  branchId: z.string().uuid(),
  ingredientId: z.string().uuid(),
});

export type BranchStockQuery = z.infer<typeof branchStockQuerySchema>;
export type UpdateBranchStockInput = z.infer<typeof updateBranchStockSchema>;
export type BranchIngredientQuery = z.infer<typeof branchIngredientQuerySchema>;
export type UpdateBranchIngredientInput = z.infer<typeof updateBranchIngredientSchema>;
