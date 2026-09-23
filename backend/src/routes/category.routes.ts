import { Router } from 'express';
import { validate } from '../middlewares/validate';
import { categoryQuerySchema } from '../schemas/category.schema';
import { asyncHandler } from '../utils/asyncHandler';
import * as categoryController from '../controllers/category.controller';

const router = Router();

/**
 * @swagger
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: Listar categorías (público, para catálogo)
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200: { description: Lista de categorías }
 */
router.get('/', validate(categoryQuerySchema, 'query'), asyncHandler(categoryController.listCategories));

export default router;
