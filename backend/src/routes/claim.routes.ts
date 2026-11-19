import { Router } from 'express';
import { optionalAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { createClaimSchema } from '../schemas/claim.schema';
import * as claimController from '../controllers/claim.controller';

const router = Router();

/**
 * @swagger
 * /claims:
 *   post:
 *     tags: [Claims]
 *     summary: Enviar un reclamo o sugerencia (público o autenticado)
 *     description: Permite registrar una queja o sugerencia asociada a un pedido o sucursal.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *             properties:
 *               title: { type: string, example: "Demora en la entrega" }
 *               description: { type: string, example: "El pedido llegó 40 minutos más tarde de lo previsto." }
 *               orderId: { type: string, format: uuid, nullable: true }
 *               branchId: { type: string, format: uuid, nullable: true }
 *               email: { type: string, format: email, description: "Obligatorio si el usuario es invitado" }
 *               name: { type: string, description: "Nombre del remitente si es invitado" }
 *               phone: { type: string }
 *     responses:
 *       201:
 *         description: Reclamo registrado correctamente
 *       400:
 *         description: Datos inválidos
 */
router.post(
  '/',
  optionalAuth,
  validate(createClaimSchema, 'body'),
  claimController.createClaim
);

export default router;
