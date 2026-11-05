import { z } from 'zod';

const uuidMessage = 'Debe ser un identificador (UUID) válido.';

const statusFlagsSchema = {
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{3,8}$/, 'Debe ser un color hexadecimal (ej. #3B82F6).')
    .nullable()
    .optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isTerminal: z.boolean().optional(),
  isCancellation: z.boolean().optional(),
  countsAsSale: z.boolean().optional(),
  clientCancellable: z.boolean().optional(),
  isActive: z.boolean().optional(),
  /** Rol: estado en el que nacen los pedidos nuevos. */
  isInitial: z.boolean().optional(),
  /** Rol: estado que cuenta como entrega completada en reportes. */
  isCompleted: z.boolean().optional(),
  /** Rol: estado que recalcula el ETA (salida a la calle). */
  triggersDeliveryEta: z.boolean().optional(),
};

export const createOrderStatusSchema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(50, 'Máximo 50 caracteres'),
  ...statusFlagsSchema,
  /** Estados destino permitidos desde este estado (nombres). */
  transitions: z.array(z.string().trim().min(1).max(50)).max(50).optional(),
});

export const updateOrderStatusSchema = createOrderStatusSchema.partial();

export const orderStatusParamsSchema = z.object({
  id: z.string().uuid(uuidMessage),
});

export const setOrderStatusActiveSchema = z.object({
  isActive: z.boolean(),
});

export type CreateOrderStatusInput = z.infer<typeof createOrderStatusSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type OrderStatusParamsInput = z.infer<typeof orderStatusParamsSchema>;
export type SetOrderStatusActiveInput = z.infer<typeof setOrderStatusActiveSchema>;
