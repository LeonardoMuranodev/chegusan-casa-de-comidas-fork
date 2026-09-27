import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as promotionController from '../controllers/promotion.controller';

const router = Router();

/**
 * @swagger
 * /promotions:
 *   get:
 *     tags: [Promotions]
 *     summary: Listar promociones vigentes (público)
 *     description: Devuelve solo las promociones activas para el día y franja horaria actuales.
 *     responses:
 *       200:
 *         description: Lista de promociones vigentes
 */
router.get('/', asyncHandler(promotionController.listLivePromotions));

export default router;