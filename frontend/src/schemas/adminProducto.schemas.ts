import { z } from "zod";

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
  stock: z.coerce
    .number()
    .int("Stock debe ser un número entero")
    .min(0, "Stock no puede ser negativo"),
  prepTimeMinutes: z.coerce
    .number()
    .int("Debe ser un número entero")
    .min(1, "Mínimo 1 minuto")
    .max(60, "Máximo 60 minutos"),
  categoryId: z.string().uuid("Categoría inválida"),
  imageUrl: z.string().trim().url("URL inválida").max(500, "Máximo 500"),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
});

export type ProductFormData = z.infer<typeof productFormSchema>;
