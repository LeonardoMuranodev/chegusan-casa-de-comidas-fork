import { Router } from 'express';
import { validate } from '../middlewares/validate';
import { branchQuerySchema } from '../schemas/branch.schema';
import { asyncHandler } from '../utils/asyncHandler';
import * as branchController from '../controllers/branch.controller';

const router = Router();

/**
 * @swagger
 * /branches:
 *   get:
 *     tags: [Branches]
 *     summary: Listar sucursales activas (público, para catálogo y checkout)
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
 *       200: { description: Lista de sucursales }
 */
router.get('/', validate(branchQuerySchema, 'query'), asyncHandler(branchController.listBranches));

export default router;
