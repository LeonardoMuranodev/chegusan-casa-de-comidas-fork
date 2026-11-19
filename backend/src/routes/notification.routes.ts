import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { asyncHandler } from '../utils/asyncHandler';
import * as notificationController from '../controllers/notification.controller';
import {
  listNotificationsQuerySchema,
  notificationParamsSchema,
} from '../schemas/notification.schema';

const router = Router();

// Todas las rutas requieren sesión activa
router.use(requireAuth);

/**
 * @swagger
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: Listar notificaciones del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: unreadOnly
 *         schema: { type: boolean, default: false }
 *     responses:
 *       200:
 *         description: Listado paginado de notificaciones
 *       401:
 *         description: No autenticado
 */
router.get(
  '/',
  validate(listNotificationsQuerySchema, 'query'),
  asyncHandler(notificationController.listNotifications),
);

/**
 * @swagger
 * /notifications/read-all:
 *   patch:
 *     tags: [Notifications]
 *     summary: Marcar todas las notificaciones como leídas
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Notificaciones actualizadas
 *       401:
 *         description: No autenticado
 */
router.patch(
  '/read-all',
  asyncHandler(notificationController.markAllAsRead),
);

/**
 * @swagger
 * /notifications/{id}/read:
 *   patch:
 *     tags: [Notifications]
 *     summary: Marcar una notificación individual como leída
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Notificación actualizada
 *       401:
 *         description: No autenticado
 *       404:
 *         description: Notificación no encontrada
 */
router.patch(
  '/:id/read',
  validate(notificationParamsSchema, 'params'),
  asyncHandler(notificationController.markAsRead),
);

export default router;
