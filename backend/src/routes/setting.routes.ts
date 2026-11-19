import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller';
import { optionalAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

/**
 * @swagger
 * /settings:
 *   get:
 *     tags: [Settings]
 *     summary: Obtener parámetros públicos de la tienda
 *     description: Devuelve costos de envío, compra mínima, política de promociones y estado de pausa.
 *     responses:
 *       200:
 *         description: Parámetros del sistema
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     deliveryFee: { type: number }
 *                     freeDeliveryThreshold: { type: number }
 *                     minOrderAmount: { type: number }
 *                     maxOrderAmount: { type: number }
 *                     maxDeliveryDistanceKm: { type: number }
 *                     storePaused: { type: boolean }
 *                     promotionsStackable: { type: boolean }
 *                     birthdayDiscountPercent: { type: number }
 *                     birthdayBenefitEnabled: { type: boolean }
 */
router.get('/', asyncHandler(settingsController.getPublicSettings));

/**
 * @swagger
 * /settings/birthday-status:
 *   get:
 *     tags: [Settings]
 *     summary: Consultar si el cliente actual puede aplicar el beneficio de cumpleaños
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estado del beneficio de cumpleaños
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     isEligible: { type: boolean }
 *                     discountPercent: { type: number }
 *                     message: { type: string }
 */
router.get('/birthday-status', optionalAuth, asyncHandler(settingsController.getBirthdayStatus));

export default router;
