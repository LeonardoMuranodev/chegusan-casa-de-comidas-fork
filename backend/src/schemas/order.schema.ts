import { z } from 'zod';

const orderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(100),
  observations: z.string().max(500).optional().nullable(),
});

export const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1).max(50),
  paymentMethod: z.string().min(1).max(100).optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  addressId: z.string().uuid().optional().nullable(),
  deliveryAddress: z.string().trim().min(5).max(255).optional().nullable(),
  userId: z.string().uuid().optional().nullable(),
});

export const orderParamsSchema = z.object({
  id: z.string().uuid(),
});

export const orderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['Pendiente', 'Confirmado', 'En camino', 'Entregado']).optional(),
  branchId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderParamsInput = z.infer<typeof orderParamsSchema>;
export type ListOrdersQuery = z.infer<typeof orderQuerySchema>;
