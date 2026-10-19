import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { routePreviewQuerySchema } from '../schemas/route.schema';
import { asyncHandler } from '../utils/asyncHandler';
import * as routeController from '../controllers/route.controller';

const router = Router();

/**
 * @swagger
 * /routes/preview:
 *   get:
 *     tags: [Routes]
 *     summary: Vista previa de la ruta de reparto (polyline OSRM)
 *     description: Devuelve la polyline desde la sucursal más cercana hasta el punto de entrega. Si OSRM no está disponible, devuelve la lista de puntos vacía.
 *     parameters:
 *       - in: query
 *         name: lat
 *         required: true
 *         schema: { type: number, minimum: -90, maximum: 90 }
 *       - in: query
 *         name: lon
 *         required: true
 *         schema: { type: number, minimum: -180, maximum: 180 }
 *     responses:
 *       200:
 *         description: Ruta prevista
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     branch:
 *                       type: object
 *                       nullable: true
 *                       properties:
 *                         id: { type: string, format: uuid }
 *                         name: { type: string }
 *                     points:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           latitude: { type: number }
 *                           longitude: { type: number }
 *                     distanceMeters: { type: number, nullable: true }
 *                     durationSeconds: { type: number, nullable: true }
 */
router.get('/preview', requireAuth, validate(routePreviewQuerySchema, 'query'), asyncHandler(routeController.getPreview));

export default router;
