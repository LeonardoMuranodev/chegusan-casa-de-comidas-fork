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

/**
 * @swagger
 * /promotions/{id}:
 *   get:
 *     tags: [Promotions]
 *     summary: Obtener una promoción por id (público)
 *     description: Devuelve una promoción activa con su campo isLive. 404 si no existe.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Promoción encontrada
 *       404:
 *         description: Promoción no encontrada
 */
router.get('/:id', asyncHandler(promotionController.getPublicPromotion));

export default router;