import { z } from 'zod';
import catalog from '../constants/orderStatuses.catalog.json';

/**
 * Catálogo semilla de estados de pedido: ÚNICA definición de datos del backend.
 *
 * Lo consumen el seeder `20261015000000-seed-order-statuses.js` (que puebla la
 * tabla `order_statuses` y `order_status_transitions`) y el fallback del
 * runtime (`orderStatus.service`) para tests con sync({force:true}) sin
 * seeders o entornos sin migrar. En producción la fuente de verdad es la BD,
 * que se administra desde el panel (`/admin/estados-pedido`).
 *
 * Si hay que agregar, quitar o cambiar un estado por defecto, se edita
 * `constants/orderStatuses.catalog.json` y listo: schema y seeder quedan
 * sincronizados.
 */
export interface OrderStatusDefinition {
  name: string;
  color: string | null;
  sortOrder: number;
  isTerminal: boolean;
  isCancellation: boolean;
  countsAsSale: boolean;
  clientCancellable: boolean;
  isInitial: boolean;
  isCompleted: boolean;
  triggersDeliveryEta: boolean;
}

export const ORDER_STATUS_DEFINITIONS: readonly OrderStatusDefinition[] =
  catalog.statuses;

/**
 * El catálogo es configurable desde el panel, así que el nombre de un estado
 * es un string libre: la pertenencia se valida contra la BD en runtime. El
 * frontend toma la misma decisión en `types/pedido.ts`.
 */
export type OrderStatus = string;

export const ORDER_STATUSES: OrderStatus[] = ORDER_STATUS_DEFINITIONS.map(
  (status) => status.name,
);

/**
 * Estados que NO cuentan como venta. Todo pedido que no esté en esta lista se
 * considera vendido a efectos de reportes y estadísticas de unidades.
 *
 * El proyecto no define una noción de "venta válida" en el modelo ni en la
 * máquina de estados: `ORDER_STATUS_TRANSITIONS` sólo dice qué transiciones
 * existen, y que `Entregado` y `Cancelado` sean terminales no implica que
 * todo lo anterior esté vendido. El criterio se decidió en la planificación
 * de la sección de reportes: todo excepto `Cancelado`, porque un pedido
 * cancelado devuelve el stock (ver createOrder/updateOrderStatus) y sus
 * unidades nunca fueron consumidas.
 *
 * Vive acá y no inline en cada consulta para que los reportes de productos y
 * el gráfico de facturación no diverjan si mañana cambia la definición.
 */
export const NON_SALE_ORDER_STATUSES: OrderStatus[] =
  ORDER_STATUS_DEFINITIONS.filter((status) => !status.countsAsSale).map(
    (status) => status.name,
  );

const transitionsByStatus = ORDER_STATUS_DEFINITIONS.reduce<
  Record<string, string[]>
>((acc, status) => {
  acc[status.name] = [];
  return acc;
}, {});

for (const [from, to] of catalog.transitions as [string, string][]) {
  transitionsByStatus[from]?.push(to);
}

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> =
  transitionsByStatus;

/**
 * Estados desde los que un CLIENTE (dueño del pedido) puede cancelarlo.
 *
 * Es más restrictivo que ORDER_STATUS_TRANSITIONS: el administrador puede
 * cancelar desde cualquier estado no terminal (hasta 'Despachado'), pero el
 * cliente sólo mientras el pedido todavía no entró en preparación. A partir de
 * 'En preparación' el local ya comprometió insumos/mano de obra, así que la
 * cancelación queda en manos del administrador.
 *
 * Vive acá y no inline en el servicio para que el frontend y el backend no
 * diverjan si mañana cambia la política.
 */
export const CLIENT_CANCELLABLE_STATUSES: OrderStatus[] =
  ORDER_STATUS_DEFINITIONS.filter((status) => status.clientCancellable).map(
    (status) => status.name,
  );

const orderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(100),
  // Ids de product_options elegidos por el cliente. El backend valida que
  // pertenezcan al producto, estén disponibles y respeten las reglas de
  // selección; los precios nunca llegan de acá (se recalculan desde la BD).
  optionIds: z.array(z.string().uuid()).max(20).optional(),
});

export const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1).max(50),
  // Observación libre del cliente para todo el pedido. Es opcional: si llega
  // vacía se guarda como null y no se muestra en ticket/detalle.
  observations: z
    .string()
    .trim()
    .max(250, 'Las observaciones no pueden superar los 250 caracteres.')
    .optional()
    .nullable(),
  paymentMethod: z.string().min(1).max(100).optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  expectedBranchId: z.string().uuid().optional().nullable(),
  addressId: z.string().uuid().optional().nullable(),
  deliveryAddress: z.string().trim().min(5).max(255).optional().nullable(),
  couponCode: z.string().trim().toUpperCase().max(50).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  userId: z.string().uuid().optional().nullable(),
});

export const estimatePreviewSchema = z.object({
  items: z.array(orderItemSchema).min(1).max(50),
  branchId: z.string().uuid().optional().nullable(),
  deliveryAddress: z.string().trim().min(5).max(255).optional().nullable(),
  couponCode: z.string().trim().toUpperCase().max(50).optional().nullable(),
});

export const orderParamsSchema = z.object({
  id: z.string().uuid(),
});

export const orderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  // El catálogo de estados es configurable en BD: la validación contra los
  // estados vigentes se hace en order.service (contra getOrderStatusConfig()).
  status: z.string().trim().min(1, 'El estado no puede estar vacío.').max(50).optional(),
  branchId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
});

/**
 * Motivo de cancelación: obligatorio cuando el destino es un estado de
 * cancelación. El mínimo se valida en el servicio (no en el schema del body)
 * para no pisar los errores de dominio (transición inválida, pedido no
 * cancelable) con un 400 de validación.
 */
export const cancellationReasonSchema = z
  .string({
    required_error: 'El motivo de cancelación es obligatorio.',
    invalid_type_error: 'El motivo de cancelación es obligatorio.',
  })
  .trim()
  .min(15, 'El motivo debe tener al menos 15 caracteres.')
  .max(250, 'El motivo no puede superar los 250 caracteres.');

export const updateOrderStatusSchema = z.object({
  // Ver comentario en orderQuerySchema: la pertenencia al catálogo dinámico
  // se valida en updateOrderStatus para poder responder 400 VALIDATION_ERROR
  // con issues[0].field === 'status' cuando el estado no existe.
  status: z.string().trim().min(1, 'El estado no puede estar vacío.').max(50),
  // Solo se usa cuando `status` es una cancelación; en el resto se ignora.
  reason: z
    .string()
    .trim()
    .max(250, 'El motivo no puede superar los 250 caracteres.')
    .optional(),
});

/**
 * Body del PATCH /orders/:id/cancel. El preprocess permite seguir llamando al
 * endpoint sin body (tests/consumidores viejos): el servicio devuelve el error
 * de validación del motivo cuando la cancelación es elegible.
 */
export const cancelOrderSchema = z.preprocess(
  (value) => value ?? {},
  z.object({
    reason: z
      .string()
      .trim()
      .max(250, 'El motivo no puede superar los 250 caracteres.')
      .optional(),
  }),
);

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type EstimatePreviewInput = z.infer<typeof estimatePreviewSchema>;
export type OrderParamsInput = z.infer<typeof orderParamsSchema>;
export type ListOrdersQuery = z.infer<typeof orderQuerySchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
