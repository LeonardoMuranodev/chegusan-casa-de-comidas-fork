import { Router } from 'express';
import * as couponController from '../controllers/coupon.controller';
import { optionalAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Endpoint cliente para validar cupón en el checkout
/**
 * @swagger
 * /coupons/validate:
 *   post:
 *     tags: [Coupons]
 *     summary: Validar un cupón de descuento en el checkout
 *     description: Comprueba vigencia, límites de uso y calcula el descuento aplicable sobre el subtotal.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - subtotal
 *             properties:
 *               code:
 *                 type: string
 *                 description: Código de cupón
 *                 example: BIENVENIDO10
 *               subtotal:
 *                 type: number
 *                 description: Subtotal de la orden para verificar compra mínima
 *                 example: 8500
 *     responses:
 *       200:
 *         description: Cupón válido con el cálculo del descuento
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     valid: { type: boolean }
 *                     discountAmount: { type: number }
 *                     coupon:
 *                       type: object
 *                       properties:
 *                         id: { type: string, format: uuid }
 *                         code: { type: string }
 *                         discountType: { type: string, enum: [percentage, fixed] }
 *                         discountValue: { type: number }
 *       400:
 *         description: Cupón vencido, no aplicable o compra mínima no alcanzada
 *       404:
 *         description: Cupón no encontrado
 */
router.post('/validate', optionalAuth, asyncHandler(couponController.validateClientCoupon));

export default router;
