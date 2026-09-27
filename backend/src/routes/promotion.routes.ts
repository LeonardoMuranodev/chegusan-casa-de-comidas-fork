import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as promotionController from '../controllers/promotion.controller';

const router = Router();

/**
 * @swagger
 * /promotions:
 *   get:
 *     tags: [Promotions]
 *     summary: Listar promociones activas (público)
 *     description: Devuelve todas las promociones activas. Cada una incluye el campo isLive, que indica si la promoción aplica en el día y franja horaria actuales.
 *     responses:
 *       200:
 *         description: Lista de promociones activas
 */
router.get('/', asyncHandler(promotionController.listActivePromotions));

export default router;