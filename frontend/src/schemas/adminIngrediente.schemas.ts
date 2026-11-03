import { z } from "zod";

export const ingredientFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Mínimo 1 carácter")
    .max(120, "Máximo 120 caracteres"),
  unit: z
    .string()
    .trim()
    .min(1, "Indicá la unidad")
    .max(20, "Máximo 20 caracteres"),
  minStockAlertDefault: z.coerce
    .number()
    .int("Debe ser un número entero")
    .min(0, "No puede ser negativo"),
  isActive: z.boolean(),
  branchIds: z
    .array(z.string().uuid())
    .min(1, "Elegí al menos una sucursal"),
});

export type IngredientFormData = z.infer<typeof ingredientFormSchema>;
