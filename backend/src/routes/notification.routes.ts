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

router.get(
  '/',
  validate(listNotificationsQuerySchema, 'query'),
  asyncHandler(notificationController.listNotifications),
);

router.patch(
  '/read-all',
  asyncHandler(notificationController.markAllAsRead),
);

router.patch(
  '/:id/read',
  validate(notificationParamsSchema, 'params'),
  asyncHandler(notificationController.markAsRead),
);

export default router;
