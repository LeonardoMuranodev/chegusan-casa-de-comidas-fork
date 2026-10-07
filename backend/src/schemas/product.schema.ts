import { z } from 'zod';

const productFields = {
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().positive().finite(),
  categoryId: z.string().uuid(),
  imageUrl: z.string().url().max(500),
  stock: z.number().int().min(0),
  prepTimeMinutes: z.number().int().min(1).max(60),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
};

export const createProductSchema = z.object({
  ...productFields,
  stock: z.number().int().min(0).optional().default(0),
  prepTimeMinutes: z.number().int().min(1).max(60).optional().default(10),
  isAvailable: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
});

export const updateProductSchema = z.object(productFields).partial();

export const productParamsSchema = z.object({
  id: z.string().uuid(),
});

export const productQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  categoryId: z.string().uuid().optional(),
  isAvailable: z.enum(['true', 'false']).optional(),
  isFeatured: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(200).optional(),
  stockMax: z.coerce.number().int().min(0).optional(),
  outOfStock: z.enum(['true', 'false']).optional(),
  sort: z.enum(['name', 'stock']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
  deleted: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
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
    });
  });

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductParamsInput = z.infer<typeof productParamsSchema>;
export type ListProductsQuery = z.infer<typeof productQuerySchema>;
export type SetProductStatusInput = z.infer<typeof setProductStatusSchema>;
export type ProductOptionInput = z.infer<typeof upsertProductOptionsSchema>['options'][number];
export type UpsertProductOptionsInput = z.infer<typeof upsertProductOptionsSchema>;