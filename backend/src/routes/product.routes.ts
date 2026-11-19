import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import { validate } from '../middlewares/validate';
import {
  createProductSchema,
  productParamsSchema,
  productQuerySchema,
  setProductStatusSchema,
  updateProductSchema,
  upsertProductOptionsSchema,
  upsertProductRecipeSchema,
} from '../schemas/product.schema';
import { asyncHandler } from '../utils/asyncHandler';
import { requireAuth, requireRole, optionalAuth } from '../middlewares/auth.middleware';

const router = Router();

/**
 * @swagger
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: Listar productos (paginado y con filtros)
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: categoryId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: branchId
 *         description: >-
 *           Calcula stock y filtros (stockMax/outOfStock) para esa sucursal.
 *           El universo se limita a los productos asignados a la sucursal.
 *           Sin branchId se usa el máximo global entre sucursales.
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: isAvailable
 *         schema: { type: boolean }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: stockMax
 *         description: Trae productos con stock menor al valor indicado
 *         schema: { type: integer, minimum: 0 }
 *       - in: query
 *         name: outOfStock
 *         description: Trae solo productos sin stock
 *         schema: { type: boolean }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [name, stock], default: name }
 *       - in: query
 *         name: order
 *         schema: { type: string, enum: [asc, desc], default: asc }
 *     responses:
 *       200:
 *         description: Lista de productos
 *       400:
 *         description: Error de validacion
 */
router.get(
  '/',
  optionalAuth,
  validate(productQuerySchema, 'query'),
  asyncHandler(productController.listProducts),
);

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Obtener un producto por id
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Producto encontrado
 *       404:
 *         description: Producto no encontrado
 */
router.get(
  '/:id',
  optionalAuth,
  validate(productParamsSchema, 'params'),
  asyncHandler(productController.getProduct),
);

/**
 * @swagger
 * /products:
 *   post:
 *     tags: [Products]
 *     summary: Crear un producto
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price, categoryId]
 *             properties:
 *               name: { type: string, maxLength: 200 }
 *               description: { type: string, nullable: true }
 *               price: { type: number, minimum: 0.01 }
 *               categoryId: { type: string, format: uuid }
 *               imageUrl: { type: string, format: uri, nullable: true }
 *               stock: { type: integer, minimum: 0 }
 *               prepTimeMinutes: { type: integer, minimum: 1, maximum: 60 }
 *               isAvailable: { type: boolean, default: true }
 *     responses:
 *       201:
 *         description: Producto creado
 *       400:
 *         description: Error de validacion o categoria invalida
 */
router.post(
  '/',
  requireAuth,
  requireRole(['administrador']),
  validate(createProductSchema),
  asyncHandler(productController.createProduct),
);

/**
 * @swagger
 * /products/{id}:
 *   patch:
 *     tags: [Products]
 *     summary: Actualizar parcialmente un producto
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string, maxLength: 200 }
 *               description: { type: string, nullable: true }
 *               price: { type: number, minimum: 0.01 }
 *               categoryId: { type: string, format: uuid }
 *               imageUrl: { type: string, format: uri, nullable: true }
 *               stock: { type: integer, minimum: 0 }
 *               prepTimeMinutes: { type: integer, minimum: 1, maximum: 60 }
 *               isAvailable: { type: boolean }
 *     responses:
 *       200:
 *         description: Producto actualizado
 *       400:
 *         description: Error de validacion o categoria invalida
 *       404:
 *         description: Producto no encontrado
 */
router.patch(
  '/:id',
  requireAuth,
  requireRole(['administrador']),
  validate(productParamsSchema, 'params'),
  validate(updateProductSchema),
  asyncHandler(productController.updateProduct),
);

/**
 * @swagger
 * /products/{id}:
 *   delete:
 *     tags: [Products]
 *     summary: Eliminar un producto (borrado logico)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Producto eliminado
 *       404:
 *         description: Producto no encontrado
 */
router.delete(
  '/:id',
  requireAuth,
  requireRole(['administrador']),
  validate(productParamsSchema, 'params'),
  asyncHandler(productController.deleteProduct),
);

/**
 * @swagger
 * /products/{id}/status:
 *   patch:
 *     tags: [Products]
 *     summary: Activar o desactivar un producto (oculta del catalogo)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isAvailable]
 *             properties:
 *               isAvailable: { type: boolean }
 *     responses:
 *       200:
 *         description: Producto actualizado
 *       404:
 *         description: Producto no encontrado
 */
router.patch(
  '/:id/status',
  requireAuth,
  requireRole(['administrador']),
  validate(productParamsSchema, 'params'),
  validate(setProductStatusSchema),
  asyncHandler(productController.setProductStatus),
);

/**
 * @swagger
 * /products/{id}/restore:
 *   post:
 *     tags: [Products]
 *     summary: Restaurar un producto borrado (borrado logico)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Producto restaurado
 *       404:
 *         description: Producto no encontrado
 */
router.post(
  '/:id/restore',
  requireAuth,
  requireRole(['administrador']),
  validate(productParamsSchema, 'params'),
  asyncHandler(productController.restoreProduct),
);

/**
 * @swagger
 * /products/{id}/options:
 *   put:
 *     tags: [Products]
 *     summary: Reemplazar las opciones de personalizacion de un producto
 *     description: >-
 *       Recibe el conjunto completo de opciones (ingredientes adicionales,
 *       eliminables, tamaños y sabores). Borra las anteriores y crea las
 *       nuevas en una transacción. Las opciones de tipo remove siempre
 *       guardan priceDelta 0.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [options]
 *             properties:
 *               options:
 *                 type: array
 *                 maxItems: 50
 *                 items:
 *                   type: object
 *                   required: [type, name]
 *                   properties:
 *                     type: { type: string, enum: [extra, remove, size, flavor] }
 *                     name: { type: string, minLength: 1, maxLength: 120 }
 *                     priceDelta: { type: number, minimum: 0, default: 0 }
 *                     isAvailable: { type: boolean, default: true }
 *                     sortOrder: { type: integer, minimum: 0, default: 0 }
 *     responses:
 *       200:
 *         description: Opciones actualizadas (devuelve el producto con sus opciones)
 *       400:
 *         description: Error de validacion
 *       404:
 *         description: Producto no encontrado
 */
router.put(
  '/:id/options',
  requireAuth,
  requireRole(['administrador']),
  validate(productParamsSchema, 'params'),
  validate(upsertProductOptionsSchema),
  asyncHandler(productController.updateProductOptions),
);

/**
 * @swagger
 * /products/{id}/recipe:
 *   get:
 *     tags: [Products]
 *     summary: Obtener la receta de un producto
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Receta del producto
 *       404:
 *         description: Producto no encontrado
 *   put:
 *     tags: [Products]
 *     summary: Reemplazar la receta de un producto
 *     description: >-
 *       Recibe el conjunto completo de ingredientes y cantidades. La receta es
 *       obligatoria (al menos un ingrediente).
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [recipe]
 *             properties:
 *               recipe:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 50
 *                 items:
 *                   type: object
 *                   required: [ingredientId, quantity]
 *                   properties:
 *                     ingredientId: { type: string, format: uuid }
 *                     quantity: { type: integer, minimum: 1 }
 *                     sortOrder: { type: integer, minimum: 0 }
 *     responses:
 *       200:
 *         description: Producto con su receta actualizada
 *       400:
 *         description: Error de validacion
 *       404:
 *         description: Producto no encontrado
 */
router.get(
  '/:id/recipe',
  requireAuth,
  requireRole(['administrador']),
  validate(productParamsSchema, 'params'),
  asyncHandler(productController.getProductRecipe),
);

router.put(
  '/:id/recipe',
  requireAuth,
  requireRole(['administrador']),
  validate(productParamsSchema, 'params'),
  validate(upsertProductRecipeSchema),
  asyncHandler(productController.updateProductRecipe),
);

export default router;