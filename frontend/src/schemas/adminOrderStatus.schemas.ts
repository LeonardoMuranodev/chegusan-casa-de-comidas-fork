import { z } from "zod";

export const orderStatusFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(50, "Máximo 50 caracteres"),
  /** Vacío = sin color propio (se usa la variante de badge por defecto). */
  color: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^#[0-9a-fA-F]{3,8}$/.test(value),
      "Debe ser un color hexadecimal (ej. #3B82F6)",
    ),
  sortOrder: z.coerce
    .number()
    .int("Debe ser un número entero")
    .min(0, "Mínimo 0")
    .max(999, "Máximo 999"),
  isTerminal: z.boolean(),
  isCancellation: z.boolean(),
  countsAsSale: z.boolean(),
  clientCancellable: z.boolean(),
  isActive: z.boolean(),
  /** Rol: estado en el que nacen los pedidos nuevos. */
  isInitial: z.boolean(),
  /** Rol: estado que cuenta como entrega completada en reportes. */
  isCompleted: z.boolean(),
  /** Rol: estado que recalcula el ETA al salir a la calle. */
  triggersDeliveryEta: z.boolean(),
  /** Nombres de los estados destino permitidos desde este. */
  transitions: z.array(z.string().trim().min(1).max(50)).max(50),
});

export type OrderStatusFormData = z.infer<typeof orderStatusFormSchema>;
