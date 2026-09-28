import { z } from 'zod';

export const ORDER_STATUSES = [
  'Pendiente',
  'Confirmado',
  'En preparación',
  'Listo para entregar',
  'Despachado',
  'En camino',
  'Entregado',
  'Cancelado',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pendiente: ['Confirmado', 'Cancelado'],
  Confirmado: ['En preparación', 'Cancelado'],
  'En preparación': ['Listo para entregar', 'Cancelado'],
  'Listo para entregar': ['Despachado', 'Cancelado'],
  Despachado: ['En camino', 'Cancelado'],
  'En camino': ['Entregado'],
  Entregado: [],
  Cancelado: [],
};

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
  status: z.enum(ORDER_STATUSES, {
    errorMap: () => ({ message: 'El estado especificado no es válido.' }),
  }).optional(),
  branchId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, {
    errorMap: () => ({ message: 'El estado especificado no es válido.' }),
  }),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderParamsInput = z.infer<typeof orderParamsSchema>;
export type ListOrdersQuery = z.infer<typeof orderQuerySchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
