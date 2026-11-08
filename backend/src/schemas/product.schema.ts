import { z } from 'zod';

const productFields = {
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().positive().finite(),
  categoryId: z.string().uuid(),
  imageUrl: z.string().url().max(500),
  prepTimeMinutes: z.number().int().min(1).max(60),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
};

export const recipeItemSchema = z.object({
  ingredientId: z.string().uuid(),
  quantity: z.number().int().min(1),
  sortOrder: z.number().int().min(0).optional(),
});

export const productRecipeSchema = z
  .array(recipeItemSchema)
  .min(1, 'El producto debe tener al menos un ingrediente en su receta.')
  .max(50)
  .superRefine((items, ctx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.ingredientId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, 'ingredientId'],
          message: 'El ingrediente está repetido en la receta.',
        });
      }
      seen.add(item.ingredientId);
    });
  });

export const createProductSchema = z.object({
  ...productFields,
  prepTimeMinutes: z.number().int().min(1).max(60).optional().default(10),
  isAvailable: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  /** Receta obligatoria: todo producto se compone de ingredientes. */
  recipe: productRecipeSchema,
  /**
   * Sucursales donde se ofrece el producto. Si se omite, se asigna a todas
   * las sucursales existentes (compatibilidad con el flujo anterior).
   */
  branchIds: z.array(z.string().uuid()).optional(),
});

export const updateProductSchema = z
  .object({
    ...productFields,
    recipe: productRecipeSchema.optional(),
    branchIds: z.array(z.string().uuid()).optional(),
  })
  .partial();

export const productParamsSchema = z.object({
  id: z.string().uuid(),
});

export const productQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  categoryId: z.string().uuid().optional(),
  // Cuando viene, el stock (y los filtros stockMax/outOfStock) se calculan
  // para esa sucursal en lugar del máximo global entre sucursales.
  branchId: z.string().uuid().optional(),
  isAvailable: z.enum(['true', 'false']).optional(),
  isFeatured: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(200).optional(),
  stockMax: z.coerce.number().int().min(0).optional(),
  outOfStock: z.enum(['true', 'false']).optional(),
  sort: z.enum(['name', 'stock']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
});

export const setProductStatusSchema = z.object({
  isAvailable: z.boolean(),
});

/**
 * Tipos de personalizacion posibles para un producto:
 * - extra:   ingrediente adicional con precio extra
 * - remove:  ingrediente incluido que el cliente puede quitar (nunca descuenta)
 * - size:    tamaño con diferencia de precio
 * - flavor:  sabor disponible para el producto
 */
export const PRODUCT_OPTION_TYPES = ['extra', 'remove', 'size', 'flavor'] as const;

const productOptionFields = {
  type: z.enum(PRODUCT_OPTION_TYPES),
  name: z.string().trim().min(1).max(120),
  priceDelta: z.number().min(0).finite().optional().default(0),
  isAvailable: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).optional().default(0),
  /** Ingrediente impactado por la opción (opcional). */
  ingredientId: z.string().uuid().nullable().optional(),
  /** Variación de consumo por unidad: positiva extra, negativa remove. */
  quantityDelta: z.number().int().optional().default(0),
};

// Reemplazo total: el admin manda el conjunto completo de opciones del
// producto y el servicio borra y re-crea en una transacción. Un solo
// endpoint cubre crear, editar, deshabilitar y eliminar opciones.
export const upsertProductOptionsSchema = z
  .object({
    options: z.array(z.object(productOptionFields)).max(50),
  })
  .superRefine((value, ctx) => {
    value.options.forEach((option, index) => {
      if (option.type === 'remove' && option.priceDelta !== 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options', index, 'priceDelta'],
          message: 'Quitar un ingrediente no puede tener precio adicional.',
        });
      }
      if (option.type === 'extra' && option.quantityDelta < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options', index, 'quantityDelta'],
          message: 'Un adicional no puede consumir menos ingrediente.',
        });
      }
      if (option.type === 'remove' && option.quantityDelta > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options', index, 'quantityDelta'],
          message: 'Quitar un ingrediente no puede consumir más ingrediente.',
        });
      }
      if (
        (option.type === 'size' || option.type === 'flavor') &&
        option.quantityDelta !== 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options', index, 'quantityDelta'],
          message: 'Solo los adicionales y las remociones afectan el consumo.',
        });
      }
    });
  });

export const upsertProductRecipeSchema = z.object({
  recipe: productRecipeSchema,
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductParamsInput = z.infer<typeof productParamsSchema>;
export type ListProductsQuery = z.infer<typeof productQuerySchema>;
export type SetProductStatusInput = z.infer<typeof setProductStatusSchema>;
export type ProductOptionInput = z.infer<typeof upsertProductOptionsSchema>['options'][number];
export type UpsertProductOptionsInput = z.infer<typeof upsertProductOptionsSchema>;
export type ProductRecipeItemInput = z.infer<typeof recipeItemSchema>;
export type UpsertProductRecipeInput = z.infer<typeof upsertProductRecipeSchema>;
