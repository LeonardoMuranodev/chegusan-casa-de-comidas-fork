import { z } from "zod";

export const productRecipeItemSchema = z.object({
  ingredientId: z.string().uuid("Elegí un ingrediente"),
  quantity: z.coerce
    .number()
    .int("La cantidad debe ser un número entero")
    .min(1, "Mínimo 1"),
});

export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Mínimo 1 carácter")
    .max(200, "Máximo 200 caracteres"),
  description: z
    .string()
    .trim()
    .max(5000, "Máximo 5000")
    .optional()
    .nullable()
    .transform((v) => (typeof v === "string" && v.trim() ? v : null)),
  price: z.coerce.number().positive("Precio debe ser positivo"),
  prepTimeMinutes: z.coerce
    .number()
    .int("Debe ser un número entero")
    .min(1, "Mínimo 1 minuto")
    .max(60, "Máximo 60 minutos"),
  categoryId: z.string().uuid("Categoría inválida"),
  imageUrl: z.string().trim().url("URL inválida").max(500, "Máximo 500"),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
  /** Todo producto se compone de al menos un ingrediente. */
  recipe: z
    .array(productRecipeItemSchema)
    .min(1, "Agregá al menos un ingrediente a la receta")
    .max(50, "Máximo 50 ingredientes"),
  /** Sucursales donde se ofrece el producto. */
  branchIds: z
    .array(z.string().uuid())
    .min(1, "Elegí al menos una sucursal"),
});

export type ProductFormData = z.infer<typeof productFormSchema>;
export type ProductRecipeFormItem = z.infer<typeof productRecipeItemSchema>;
