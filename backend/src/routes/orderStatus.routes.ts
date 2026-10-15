import { Router } from 'express';
import * as orderStatusController from '../controllers/orderStatus.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

/**
 * @swagger
 * /order-statuses:
 *   get:
 *     tags: [OrderStatuses]
 *     summary: Catálogo de estados de pedido (público)
 *     description: Estados activos ordenados con sus transiciones permitidas.
 *     responses:
 *       200:
 *         description: Catálogo de estados
 */
router.get('/', asyncHandler(orderStatusController.listPublicOrderStatuses));

export default router;
