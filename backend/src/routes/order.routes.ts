import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { validate } from '../middlewares/validate';
import { cancelOrderSchema, createOrderSchema, estimatePreviewSchema, orderParamsSchema, orderQuerySchema } from '../schemas/order.schema';
import { asyncHandler } from '../utils/asyncHandler';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';

const router = Router();

/**
 * @swagger
 * /orders:
 *   post:
 *     tags: [Orders]
 *     summary: Crear un pedido (transacción Pendiente -> Confirmado)
 *     description: Recibe el carrito simulado con pago y lo guarda atómico en orders, order_details y status_histories
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [productId, quantity]
 *                   properties:
 *                     productId: { type: string, format: uuid }
 *                     quantity: { type: integer, minimum: 1 }
 *               observations: { type: string, maxLength: 250, nullable: true, description: "Observación opcional para todo el pedido" }
 *               paymentMethod: { type: string, maxLength: 100, nullable: true, example: "Efectivo" }
 *               branchId: { type: string, format: uuid, nullable: true }
 *               addressId: { type: string, format: uuid, nullable: true }
 *               deliveryAddress: { type: string, maxLength: 255, nullable: true }
 *               latitude: { type: number, minimum: -90, maximum: 90, nullable: true }
 *               longitude: { type: number, minimum: -180, maximum: 180, nullable: true }
 *               userId: { type: string, format: uuid, nullable: true }
 *     responses:
 *       201:
 *         description: Pedido creado con estado Confirmado
 *       400:
 *         description: Error de validacion o producto no disponible
 */
router.post('/', requireAuth, requireRole(['usuario', 'administrador']), validate(createOrderSchema), asyncHandler(orderController.createOrder));

/**
 * @swagger
 * /orders/estimate-preview:
 *   post:
 *     tags: [Orders]
 *     summary: Estimar tiempo de entrega (prep max + viaje) sin crear el pedido
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [productId, quantity]
 *                   properties:
 *                     productId: { type: string, format: uuid }
 *                     quantity: { type: integer, minimum: 1 }
 *               branchId: { type: string, format: uuid, nullable: true }
 *               deliveryAddress: { type: string, minLength: 5, maxLength: 255, nullable: true }
 *     responses:
 *       200:
 *         description: Estimación de entrega
 */
router.post('/estimate-preview', requireAuth, validate(estimatePreviewSchema), asyncHandler(orderController.previewEstimate));

/**
 * @swagger
 * /orders:
 *   get:
 *     tags: [Orders]
 *     summary: Listar pedidos (historial paginado)
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [Pendiente, Confirmado, En preparación, Listo para entregar, Despachado, En camino, Entregado, Cancelado] }
 *     responses:
 *       200:
 *         description: Lista de pedidos
 */
router.get('/', requireAuth, validate(orderQuerySchema, 'query'), asyncHandler(orderController.listOrders));

router.get('/stats', requireAuth, asyncHandler(orderController.getOrderStats));

/**
 * @swagger
 * /orders/stats/top-products:
 *   get:
 *     tags: [Orders]
 *     summary: Productos con mayor facturación (excluye pedidos cancelados)
 *     parameters:
 *       - in: query
 *         name: limit
 *         required: false
 *         schema: { type: integer, minimum: 1, maximum: 20, default: 8 }
 *       - in: query
 *         name: period
 *         required: false
 *         description: Filtrar por período. Omítase para todo el historial.
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         required: false
 *         description: |-
 *           Mes calendario (YYYY-MM). Requerido cuando period=month. Cuando period=week filtra la semana dentro de ese mes.
 *           Por defecto el mes actual.
 *         schema: { type: string, pattern: "^\\d{4}-(0[1-9]|1[0-2])$" }
 *       - in: query
 *         name: week
 *         required: false
 *         description: Semana del mes (1-5) cuando period=week y se envía month. Cada semana son 7 días (la 5 puede quedar corta al fin de mes).
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *     responses:
 *       200:
 *         description: Lista de productos ordenados por facturación descendente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       productId: { type: string, format: uuid }
 *                       name: { type: string }
 *                       revenue: { type: number }
 *                       totalQuantity: { type: integer }
 */
router.get('/stats/top-products', requireAuth, asyncHandler(orderController.getTopProducts));

/**
 * @swagger
 * /orders/{id}/cancel:
 *   patch:
 *     tags: [Orders]
 *     summary: Cancelar el propio pedido (cliente)
 *     description: >-
 *       Cancela un pedido del usuario autenticado. Sólo se permite mientras el
 *       pedido esté en 'Pendiente' o 'Confirmado'. A partir de 'En preparación'
 *       la cancelación queda en manos del administrador. Restituye el stock
 *       reservado al crear el pedido y registra el cambio en el historial.
 *       El motivo es obligatorio y debe tener entre 15 y 250 caracteres.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason:
 *                 type: string
 *                 minLength: 15
 *                 maxLength: 250
 *                 example: El cliente ya no desea recibir el pedido
 *     responses:
 *       200:
 *         description: Pedido cancelado
 *       400:
 *         description: El pedido ya no puede cancelarse (ORDER_NOT_CANCELLABLE) o id inválido
 *       401:
 *         description: No autenticado
 *       403:
 *         description: El pedido no pertenece al usuario
 *       404:
 *         description: Pedido no encontrado
 */
router.patch(
  '/:id/cancel',
  requireAuth,
  requireRole(['usuario', 'administrador']),
  validate(orderParamsSchema, 'params'),
  validate(cancelOrderSchema, 'body'),
  asyncHandler(orderController.cancelOrder),
);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Obtener un pedido por id (seguimiento)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Pedido encontrado
 *       404:
 *         description: Pedido no encontrado
 */
router.get('/:id', requireAuth, validate(orderParamsSchema, 'params'), asyncHandler(orderController.getOrder));

export default router;
