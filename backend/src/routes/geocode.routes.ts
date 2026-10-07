import { Router } from 'express';
import { validate } from '../middlewares/validate';
import { geocodeReverseQuerySchema, geocodeSearchQuerySchema } from '../schemas/geocode.schema';
import { asyncHandler } from '../utils/asyncHandler';
import * as geocodeController from '../controllers/geocode.controller';

const router = Router();

/**
 * @swagger
 * /geocode/search:
 *   get:
 *     tags: [Geocode]
 *     summary: Autocompletar direcciones (proxy Nominatim con cache)
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string, minLength: 3 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 10, default: 5 }
 *     responses:
 *       200: { description: Lista de lugares }
 */
router.get('/search', validate(geocodeSearchQuerySchema, 'query'), asyncHandler(geocodeController.search));

/**
 * @swagger
 * /geocode/reverse:
 *   get:
 *     tags: [Geocode]
 *     summary: Dirección a partir de coordenadas (proxy Nominatim con cache)
 *     parameters:
 *       - in: query
 *         name: lat
 *         required: true
 *         schema: { type: number }
 *       - in: query
 *         name: lon
 *         required: true
 *         schema: { type: number }
 *     responses:
 *       200: { description: Lugar resuelto }
 */
router.get('/reverse', validate(geocodeReverseQuerySchema, 'query'), asyncHandler(geocodeController.reverse));

export default router;
