import * as couponController from '../controllers/coupon.controller';
import * as settingsController from '../controllers/settings.controller';
import { updateSettingsSchema } from '../schemas/settings.schema';
import { NextFunction, Request, Response, Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  attachAdminScope,
  forceScopedBranchQuery,
  globalAdminOnly,
  requirePanelRole,
  validateBranchScope,
} from '../middlewares/adminScope.middleware';
import { validate } from '../middlewares/validate';
import {
  createUserSchema,
  setUserStatusSchema,
  userParamsSchema,
  userQuerySchema,
} from '../schemas/user.schema';
import { asyncHandler } from '../utils/asyncHandler';
import * as roleController from '../controllers/role.controller';
import * as userController from '../controllers/user.controller';
import * as claimController from '../controllers/claim.controller';
import * as promotionController from '../controllers/promotion.controller';
import * as branchController from '../controllers/branch.controller';
import {
  createPromotionSchema,
  promotionParamsSchema,
  promotionProductOptionsQuerySchema,
  promotionQuerySchema,
  updatePromotionSchema,
} from '../schemas/promotion.schema';
import {
  branchParamsSchema,
  branchQuerySchema,
  createBranchSchema,
  setBranchStatusSchema,
  updateBranchSchema,
} from '../schemas/branch.schema';
import * as categoryController from '../controllers/category.controller';
import * as orderController from '../controllers/order.controller';
import * as orderStatusController from '../controllers/orderStatus.controller';
import {
  createOrderStatusSchema,
  orderStatusParamsSchema,
  setOrderStatusActiveSchema,
  updateOrderStatusSchema as updateOrderStatusBodySchema,
} from '../schemas/orderStatus.schema';
import {
  categoryParamsSchema,
  categoryQuerySchema,
  createCategorySchema,
  setCategoryStatusSchema,
  updateCategorySchema,
} from '../schemas/category.schema';
import { claimQuerySchema, updateClaimStatusSchema } from '../schemas/claim.schema';
import { orderParamsSchema, updateOrderStatusSchema } from '../schemas/order.schema';
import { reportQuerySchema } from '../schemas/report.schema';
import {
  attendedOrdersQuerySchema,
  productsByBranchQuerySchema,
  salesByBranchQuerySchema,
} from '../schemas/reports/branches.schema';
import {
  ordersByBranchQuerySchema,
  ordersByStatusQuerySchema,
  ordersByDayQuerySchema,
  avgDeliveryTimeQuerySchema,
  orderStatusTimesQuerySchema,
  cancelledOrdersQuerySchema,
} from '../schemas/reports/orders.schema';
import {
  promotionsMoreUsedQuerySchema,
  promotionsLeastUsedQuerySchema,
  promotionsTopRevenueQuerySchema,
  promotionSalesImpactQuerySchema,
} from '../schemas/reports/promotions.schema';
import {
  customersOverviewQuerySchema,
  topCustomersQuerySchema,
  customersActivityQuerySchema,
  customersPreferencesQuerySchema,
  inactiveCustomersQuerySchema,
} from '../schemas/reports/customers.schema';
import * as reportController from '../controllers/report.controller';
import * as branchReportController from '../controllers/reports/branches.controller';
import * as promotionReportController from '../controllers/reports/promotions.controller';
import * as ordersReportController from '../controllers/reports/orders.controller';
import * as customersReportController from '../controllers/reports/customers.controller';
import * as branchStockController from '../controllers/branchStock.controller';
import * as ingredientController from '../controllers/ingredient.controller';
import { branchStockQuerySchema, updateBranchStockSchema, branchIngredientQuerySchema, branchIngredientParamsSchema, updateBranchIngredientSchema } from '../schemas/branchStock.schema';
import { createIngredientSchema, ingredientParamsSchema, ingredientQuerySchema, updateIngredientSchema } from '../schemas/ingredient.schema';

const router = Router();

const globalWriteOnly = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  return globalAdminOnly(req, res, next);
};

// Todo el panel exige sesión de panel; el alcance se resuelve por rol.
router.use(requireAuth, requirePanelRole, attachAdminScope);

// Rutas globales: usuarios, roles, estados y parámetros.
router.use('/users', globalAdminOnly);
router.use('/roles', globalAdminOnly);
router.use('/order-statuses', globalAdminOnly);
router.use('/settings', globalAdminOnly);

// Catálogo global: el regional puede leer, pero no escribir.
router.use(['/categories', '/ingredients', '/promotions'], globalWriteOnly);

// Pedidos y reportes heredan el branchId del regional.
router.use(['/orders', '/reports'], forceScopedBranchQuery);

/**
 * @swagger
 * /admin/users:
 *   get:
 *     tags: [Users]
 *     summary: Listar usuarios (paginado y con filtros)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: roleId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: branchId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Lista de usuarios
 *       400:
 *         description: Error de validacion
 *       403:
 *         description: Accion solo para administradores
 */
router.get('/users', validate(userQuerySchema, 'query'), asyncHandler(userController.listUsers));

/**
 * @swagger
 * /admin/users:
 *   post:
 *     tags: [Users]
 *     summary: Crear un usuario asignando rol (admin)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [first_name, last_name, phone, email, password, roleId]
 *             properties:
 *               first_name: { type: string, minLength: 3 }
 *               last_name: { type: string, minLength: 3 }
 *               phone: { type: string, minLength: 6 }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 5 }
 *               roleId: { type: string, format: uuid }
 *               branchId: { type: string, format: uuid, nullable: true }
 *     responses:
 *       201:
 *         description: Usuario creado
 *       400:
 *         description: Error de validacion o rol inexistente
 *       403:
 *         description: Accion solo para administradores
 *       409:
 *         description: Email ya registrado
 */
router.post('/users', validate(createUserSchema), asyncHandler(userController.createUser));

/**
 * @swagger
 * /admin/users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Obtener un usuario por id
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Usuario encontrado
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Usuario no encontrado
 */
router.get('/users/:id', validate(userParamsSchema, 'params'), asyncHandler(userController.getUser));

/**
 * @swagger
 * /admin/users/{id}/status:
 *   patch:
 *     tags: [Users]
 *     summary: Activar o desactivar un usuario (no puede conectarse si se desactiva)
 *     security:
 *       - bearerAuth: []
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
 *             required: [isActive]
 *             properties:
 *               isActive: { type: boolean }
 *     responses:
 *       200:
 *         description: Usuario actualizado
 *       400:
 *         description: No te podes desactivar a vos mismo o es el ultimo administrador
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Usuario no encontrado
 */
router.patch(
  '/users/:id/status',
  validate(userParamsSchema, 'params'),
  validate(setUserStatusSchema),
  asyncHandler(userController.setUserStatus),
);

/**
 * @swagger
 * /admin/users/{id}/restore:
 *   post:
 *     tags: [Users]
 *     summary: Restaurar un usuario borrado (borrado logico)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Usuario restaurado
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Usuario no encontrado
 */
router.post(
  '/users/:id/restore',
  validate(userParamsSchema, 'params'),
  asyncHandler(userController.restoreUser),
);

/**
 * @swagger
 * /admin/users/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Eliminar un usuario (borrado logico)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Usuario eliminado
 *       400:
 *         description: No te podes eliminar a vos mismo o es el ultimo administrador
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Usuario no encontrado
 */
router.delete(
  '/users/:id',
  validate(userParamsSchema, 'params'),
  asyncHandler(userController.deleteUser),
);

// --- Admin Address Routes ---
router.get(
  '/users/:userId/addresses',
  asyncHandler(async (req, res) => {
    const addresses = await import('../services/address.service').then(m => m.listUserAddresses(req.params.userId));
    res.json(addresses);
  })
);

router.post(
  '/users/:userId/addresses',
  asyncHandler(async (req, res) => {
    const address = await import('../services/address.service').then(m => m.createAddress(req.params.userId, req.body));
    res.status(201).json(address);
  })
);

router.delete(
  '/users/:userId/addresses/:id',
  asyncHandler(async (req, res) => {
    await import('../services/address.service').then(m => m.removeAddress(req.params.userId, req.params.id));
    res.json({ message: 'Dirección eliminada' });
  })
);

router.patch(
  '/users/:userId/addresses/:id/main',
  asyncHandler(async (req, res) => {
    const address = await import('../services/address.service').then(m => m.setMainAddress(req.params.userId, req.params.id));
    res.json(address);
  })
);


/**
 * @swagger
 * /admin/roles:
 *   get:
 *     tags: [Roles]
 *     summary: Listar roles disponibles
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de roles
 *       403:
 *         description: Accion solo para administradores
 */
router.get('/roles', asyncHandler(roleController.listRoles));

/**
 * @swagger
 * /admin/promotions:
 *   get:
 *     tags: [Promotions]
 *     summary: Listar promociones (paginado y con filtros)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: isActive
 *         schema: { type: boolean, enum: [true, false] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: branchId
 *         schema: { type: string, format: uuid }
 *         description: Filtrar por sucursal. Sin el, devuelve todas las promociones.
 *     responses:
 *       200:
 *         description: Lista de promociones (incluye productos asociados)
 *       400:
 *         description: Error de validacion
 *       403:
 *         description: Accion solo para administradores
 */
router.get(
  '/promotions',
  validate(promotionQuerySchema, 'query'),
  asyncHandler(promotionController.listPromotions),
);

/**
 * @swagger
 * /admin/promotions/product-options:
 *   get:
 *     tags: [Promotions]
 *     summary: Listar productos candidatos con stock segun el alcance de la promocion
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: branchId
 *         schema: { type: string, format: uuid }
 *         description: Sucursal de la promocion. Sin el, el stock es el maximo global.
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 100 }
 *     responses:
 *       200: { description: Productos con stock calculado para el alcance }
 *       403: { description: Accion solo para administradores }
 */
router.get(
  '/promotions/product-options',
  validate(promotionProductOptionsQuerySchema, 'query'),
  asyncHandler(promotionController.listPromotionProductOptions),
);

/**
 * @swagger
 * /admin/promotions/{id}:
 *   get:
 *     tags: [Promotions]
 *     summary: Obtener una promocion por id
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Promocion encontrada
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Promocion no encontrada
 */
router.get(
  '/promotions/:id',
  validate(promotionParamsSchema, 'params'),
  asyncHandler(promotionController.getPromotion),
);

/**
 * @swagger
 * /admin/promotions:
 *   post:
 *     tags: [Promotions]
 *     summary: Crear una promocion asignandole productos
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, type, validDays, startTime, endTime, productIds]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 150 }
 *               type: { type: string, enum: [two_for_one, off_15, happy_hour, combo] }
 *               description: { type: string, nullable: true }
 *               discountPercent: { type: integer, minimum: 1, maximum: 100, nullable: true }
 *               validDays:
 *                 type: array
 *                 items: { type: integer, minimum: 0, maximum: 6 }
 *                 description: 0=Domingo ... 6=Sabado
 *               startTime: { type: string, example: "18:00" }
 *               endTime: { type: string, example: "23:00" }
 *               imageUrl: { type: string, nullable: true }
 *               isActive: { type: boolean, default: true }
 *               branchId: { type: string, format: uuid, nullable: true, description: 'Sucursal de la promoción (null = global)' }
 *               productIds:
 *                 type: array
 *                 items: { type: string, format: uuid }
 *     responses:
 *       201:
 *         description: Promocion creada
 *       400:
 *         description: Error de validacion o producto inexistente
 *       403:
 *         description: Accion solo para administradores
 */
router.post('/promotions', validate(createPromotionSchema), asyncHandler(promotionController.createPromotion));

/**
 * @swagger
 * /admin/promotions/{id}:
 *   patch:
 *     tags: [Promotions]
 *     summary: Actualizar parcialmente una promocion (o solo su estado activa/inactiva)
 *     security:
 *       - bearerAuth: []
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
 *               name: { type: string, minLength: 2, maxLength: 150 }
 *               type: { type: string, enum: [two_for_one, off_15, happy_hour, combo] }
 *               description: { type: string, nullable: true }
 *               discountPercent: { type: integer, minimum: 1, maximum: 100, nullable: true }
 *               validDays:
 *                 type: array
 *                 items: { type: integer, minimum: 0, maximum: 6 }
 *               startTime: { type: string, example: "18:00" }
 *               endTime: { type: string, example: "23:00" }
 *               imageUrl: { type: string, nullable: true }
 *               isActive: { type: boolean }
 *               branchId: { type: string, format: uuid, nullable: true, description: 'Sucursal de la promoción (null = global)' }
 *               productIds:
 *                 type: array
 *                 items: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Promocion actualizada
 *       400:
 *         description: Error de validacion o producto inexistente
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Promocion no encontrada
 */
router.patch(
  '/promotions/:id',
  validate(promotionParamsSchema, 'params'),
  validate(updatePromotionSchema),
  asyncHandler(promotionController.updatePromotion),
);

/**
 * @swagger
 * /admin/promotions/{id}:
 *   delete:
 *     tags: [Promotions]
 *     summary: Eliminar fisicamente una promocion (elimina sus promociones-producto)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Promocion eliminada
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Promocion no encontrada
 */
router.delete(
  '/promotions/:id',
  validate(promotionParamsSchema, 'params'),
  asyncHandler(promotionController.deletePromotion),
);

// ── Branches (Sucursales) ───────────────────────────────────────────────

/**
 * @swagger
 * /admin/branches:
 *   get:
 *     tags: [Branches]
 *     summary: Listar sucursales (paginado, filtros isActive/search)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: isActive
 *         schema: { type: string, enum: [true, false] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200: { description: Lista de sucursales con horarios }
 *       403: { description: Solo administradores }
 */
router.get('/branches', validate(branchQuerySchema, 'query'), asyncHandler(branchController.listBranches));

/**
 * @swagger
 * /admin/branches/{id}:
 *   get:
 *     tags: [Branches]
 *     summary: Obtener sucursal por id (con horarios)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Sucursal encontrada }
 *       404: { description: Sucursal no encontrada }
 */
router.get('/branches/:id', globalAdminOnly, validate(branchParamsSchema, 'params'), asyncHandler(branchController.getBranch));

/**
 * @swagger
 * /admin/branches:
 *   post:
 *     tags: [Branches]
 *     summary: Crear sucursal (geocodifica address si falta lat/lng)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, street, number, city]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 120 }
 *               street: { type: string, minLength: 3, maxLength: 150 }
 *               number: { type: string, minLength: 1, maxLength: 20 }
 *               city: { type: string, minLength: 2, maxLength: 100 }
 *               phone: { type: string, nullable: true }
 *               latitude: { type: number, nullable: true }
 *               longitude: { type: number, nullable: true }
 *               isActive: { type: boolean, default: true }
 *               schedules:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     dayOfWeek: { type: integer, minimum: 0, maximum: 6 }
 *                     openingTime: { type: string, example: "10:00" }
 *                     closingTime: { type: string, example: "23:00" }
 *     responses:
 *       201: { description: Sucursal creada }
 *       409: { description: Nombre duplicado }
 */
router.post('/branches', globalAdminOnly, validate(createBranchSchema), asyncHandler(branchController.createBranch));

/**
 * @swagger
 * /admin/branches/{id}:
 *   patch:
 *     tags: [Branches]
 *     summary: Actualizar sucursal (reemplaza horarios si se envían)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Sucursal actualizada }
 *       404: { description: Sucursal no encontrada }
 */
router.patch(
  '/branches/:id',
  globalAdminOnly,
  validate(branchParamsSchema, 'params'),
  validate(updateBranchSchema),
  asyncHandler(branchController.updateBranch),
);

/**
 * @swagger
 * /admin/branches/{id}:
 *   delete:
 *     tags: [Branches]
 *     summary: Eliminar sucursal (borrado logico)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204: { description: Eliminada }
 *       404: { description: No encontrada }
 */
router.delete('/branches/:id', globalAdminOnly, validate(branchParamsSchema, 'params'), asyncHandler(branchController.deleteBranch));

/**
 * @swagger
 * /admin/branches/{id}/status:
 *   patch:
 *     tags: [Branches]
 *     summary: Activar o desactivar una sucursal
 *     security: [{ bearerAuth: [] }]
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
 *             required: [isActive]
 *             properties:
 *               isActive: { type: boolean }
 *     responses:
 *       200: { description: Sucursal actualizada }
 *       404: { description: Sucursal no encontrada }
 */
router.patch(
  '/branches/:id/status',
  globalAdminOnly,
  validate(branchParamsSchema, 'params'),
  validate(setBranchStatusSchema),
  asyncHandler(branchController.setBranchStatus),
);

/**
 * @swagger
 * /admin/branches/{id}/restore:
 *   post:
 *     tags: [Branches]
 *     summary: Restaurar una sucursal borrada (borrado logico)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Sucursal restaurada }
 *       404: { description: Sucursal no encontrada }
 */
router.post(
  '/branches/:id/restore',
  globalAdminOnly,
  validate(branchParamsSchema, 'params'),
  asyncHandler(branchController.restoreBranch),
);

/**
 * @swagger
 * /admin/branches/{id}/schedules:
 *   get:
 *     tags: [Branches]
 *     summary: Listar horarios de una sucursal
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Horarios }
 */
router.get(
  '/branches/:id/schedules',
  globalAdminOnly,
  validate(branchParamsSchema, 'params'),
  asyncHandler(async (req, res) => {
    const branch = await import('../services/branch.service').then((m) => m.getBranchById(req.params.id));
    res.json({ data: (branch as unknown as { schedules: unknown }).schedules ?? [] });
  }),
);

// ── Categories ────────────────────────────────────────────────────────

/**
 * @swagger
 * /admin/categories:
 *   get:
 *     tags: [Categories]
 *     summary: Listar categorías (paginado, filtros isActive/search)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: isActive
 *         schema: { type: string, enum: [true, false] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200: { description: Lista de categorías }
 */
router.get('/categories', validate(categoryQuerySchema, 'query'), asyncHandler(categoryController.listCategories));

/**
 * @swagger
 * /admin/categories/{id}:
 *   get:
 *     tags: [Categories]
 *     summary: Obtener categoría por id
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Categoría encontrada }
 *       404: { description: No encontrada }
 */
router.get('/categories/:id', validate(categoryParamsSchema, 'params'), asyncHandler(categoryController.getCategory));

/**
 * @swagger
 * /admin/categories:
 *   post:
 *     tags: [Categories]
 *     summary: Crear categoría
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 120 }
 *               imageUrl: { type: string, format: uri, nullable: true, maxLength: 500 }
 *               isActive: { type: boolean, default: true }
 *     responses:
 *       201: { description: Categoría creada }
 *       409: { description: Nombre duplicado }
 */
router.post('/categories', validate(createCategorySchema), asyncHandler(categoryController.createCategory));

/**
 * @swagger
 * /admin/categories/{id}:
 *   patch:
 *     tags: [Categories]
 *     summary: Actualizar categoría
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Actualizada }
 *       409: { description: Nombre duplicado }
 */
router.patch(
  '/categories/:id',
  validate(categoryParamsSchema, 'params'),
  validate(updateCategorySchema),
  asyncHandler(categoryController.updateCategory),
);

/**
 * @swagger
 * /admin/categories/{id}:
 *   delete:
 *     tags: [Categories]
 *     summary: Eliminar categoría (borrado logico, oculta sus productos)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204: { description: Eliminada }
 *       404: { description: No encontrada }
 */
router.delete('/categories/:id', validate(categoryParamsSchema, 'params'), asyncHandler(categoryController.deleteCategory));

/**
 * @swagger
 * /admin/categories/{id}/status:
 *   patch:
 *     tags: [Categories]
 *     summary: Activar o desactivar una categoría (oculta/expone del catálogo)
 *     security: [{ bearerAuth: [] }]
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
 *             required: [isActive]
 *             properties:
 *               isActive: { type: boolean }
 *     responses:
 *       200: { description: Categoría actualizada }
 *       404: { description: No encontrada }
 */
router.patch(
  '/categories/:id/status',
  validate(categoryParamsSchema, 'params'),
  validate(setCategoryStatusSchema),
  asyncHandler(categoryController.setCategoryStatus),
);

/**
 * @swagger
 * /admin/categories/{id}/restore:
 *   post:
 *     tags: [Categories]
 *     summary: Restaurar una categoría borrada y reactivar sus productos
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Categoría restaurada }
 *       404: { description: No encontrada }
 */
router.post(
  '/categories/:id/restore',
  validate(categoryParamsSchema, 'params'),
  asyncHandler(categoryController.restoreCategory),
);

// ── Claims (Reclamos) ──────────────────────────────────────────────────

/**
 * @swagger
 * /admin/claims:
 *   get:
 *     tags: [Claims]
 *     summary: Listar reclamos (paginado y filtros)
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/claims',
  validate(claimQuerySchema, 'query'),
  asyncHandler(claimController.getClaims)
);

/**
 * @swagger
 * /admin/claims/{id}:
 *   get:
 *     tags: [Claims]
 *     summary: Obtener reclamo por id
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/claims/:id',
  asyncHandler(claimController.getClaimById)
);

/**
 * @swagger
 * /admin/claims/{id}:
 *   patch:
 *     tags: [Claims]
 *     summary: Actualizar estado de un reclamo
 *     security: [{ bearerAuth: [] }]
 */
router.patch(
  '/claims/:id',
  validate(updateClaimStatusSchema, 'body'),
  asyncHandler(claimController.updateClaimStatus)
);

// ── Orders (Pedidos) ─────────────────────────────────────────────────────
/**
 * @swagger
 * /admin/orders/{id}/status:
 *   patch:
 *     tags: [Orders]
 *     summary: Actualizar el estado de un pedido (avance o cancelacion)
 *     description: >-
 *       Aplica una transicion de la maquina de estados del pedido. Rechaza
 *       saltos, retrocesos y cualquier salida desde un estado terminal con
 *       ORDER_INVALID_TRANSITION. Registra una fila de historial con la fecha
 *       y hora reales del cambio, en la misma transaccion que actualiza
 *       current_status.
 *     security: [{ bearerAuth: [] }]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pendiente, Confirmado, En preparación, Listo para entregar, Despachado, En camino, Entregado, Cancelado]
 *                 example: En preparación
 *               reason:
 *                 type: string
 *                 description: >-
 *                   Motivo de cancelación. Obligatorio cuando `status` es un
 *                   estado de cancelación; se ignora en las demás transiciones.
 *                 minLength: 15
 *                 maxLength: 250
 *                 example: El cliente pidió cancelar por demora
 *     responses:
 *       200:
 *         description: Pedido actualizado con su historial
 *       400:
 *         description: Transicion invalida (ORDER_INVALID_TRANSITION) o cuerpo invalido
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 *       404:
 *         description: Pedido no encontrado
 */
router.patch(
  '/orders/:id/status',
  validate(orderParamsSchema, 'params'),
  validate(updateOrderStatusSchema, 'body'),
  asyncHandler(orderController.updateOrderStatus)
);

// ── Order statuses (Estados de pedido configurables) ─────────────────────

/**
 * @swagger
 * /admin/order-statuses:
 *   get:
 *     tags: [OrderStatuses]
 *     summary: Listar estados de pedido (incluye inactivos) con sus transiciones
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Lista de estados configurados
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get('/order-statuses', asyncHandler(orderStatusController.listOrderStatuses));

/**
 * @swagger
 * /admin/order-statuses/{id}:
 *   get:
 *     tags: [OrderStatuses]
 *     summary: Obtener un estado de pedido por id
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Estado encontrado
 *       404:
 *         description: Estado no encontrado
 */
router.get(
  '/order-statuses/:id',
  validate(orderStatusParamsSchema, 'params'),
  asyncHandler(orderStatusController.getOrderStatus),
);

/**
 * @swagger
 * /admin/order-statuses:
 *   post:
 *     tags: [OrderStatuses]
 *     summary: Crear un estado de pedido y sus transiciones
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 50 }
 *               color: { type: string, example: "#3B82F6", nullable: true }
 *               sortOrder: { type: integer, minimum: 0 }
 *               isTerminal: { type: boolean, default: false }
 *               isCancellation: { type: boolean, default: false }
 *               countsAsSale: { type: boolean, default: true }
 *               clientCancellable: { type: boolean, default: false }
 *               isActive: { type: boolean, default: true }
 *               isInitial: { type: boolean, default: false }
 *               isCompleted: { type: boolean, default: false }
 *               triggersDeliveryEta: { type: boolean, default: false }
 *               transitions:
 *                 type: array
 *                 items: { type: string }
 *                 description: Nombres de los estados destino permitidos
 *     responses:
 *       201:
 *         description: Estado creado
 *       400:
 *         description: Datos invalidos o nombre duplicado
 *       404:
 *         description: Estado destino de transicion inexistente
 */
router.post(
  '/order-statuses',
  validate(createOrderStatusSchema),
  asyncHandler(orderStatusController.createOrderStatus),
);

/**
 * @swagger
 * /admin/order-statuses/{id}:
 *   patch:
 *     tags: [OrderStatuses]
 *     summary: Editar un estado de pedido (y opcionalmente sus transiciones)
 *     security: [{ bearerAuth: [] }]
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
 *               name: { type: string, minLength: 2, maxLength: 50 }
 *               color: { type: string, nullable: true }
 *               sortOrder: { type: integer }
 *               isTerminal: { type: boolean }
 *               isCancellation: { type: boolean }
 *               countsAsSale: { type: boolean }
 *               clientCancellable: { type: boolean }
 *               isActive: { type: boolean }
 *               isInitial: { type: boolean }
 *               isCompleted: { type: boolean }
 *               triggersDeliveryEta: { type: boolean }
 *               transitions: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: Estado actualizado
 *       400:
 *         description: Combinación de roles inválida o invariante del catálogo incumplida
 *       404:
 *         description: Estado no encontrado
 */
router.patch(
  '/order-statuses/:id',
  validate(orderStatusParamsSchema, 'params'),
  validate(updateOrderStatusBodySchema),
  asyncHandler(orderStatusController.updateOrderStatus),
);

/**
 * @swagger
 * /admin/order-statuses/{id}/status:
 *   patch:
 *     tags: [OrderStatuses]
 *     summary: Activar o desactivar un estado de pedido
 *     security: [{ bearerAuth: [] }]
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
 *             required: [isActive]
 *             properties:
 *               isActive: { type: boolean }
 *     responses:
 *       200:
 *         description: Estado actualizado
 *       404:
 *         description: Estado no encontrado
 */
router.patch(
  '/order-statuses/:id/status',
  validate(orderStatusParamsSchema, 'params'),
  validate(setOrderStatusActiveSchema),
  asyncHandler(orderStatusController.setOrderStatusActive),
);

/**
 * @swagger
 * /admin/order-statuses/{id}:
 *   delete:
 *     tags: [OrderStatuses]
 *     summary: Archivar un estado de pedido (borrado lógico)
 *     description: >-
 *       El estado deja de ofrecerse en el flujo y en el catálogo, pero la fila
 *       se conserva para que pedidos e historiales existentes sigan
 *       resolviendo. Se puede restaurar con POST /{id}/restore.
 *       No se puede archivar el estado inicial, el último completado activo ni
 *       la última cancelación activa.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Estado archivado
 *       400:
 *         description: El estado tiene un rol protegido que quedaría sin reemplazo
 *       404:
 *         description: Estado no encontrado
 */
router.delete(
  '/order-statuses/:id',
  validate(orderStatusParamsSchema, 'params'),
  asyncHandler(orderStatusController.deleteOrderStatus),
);

/**
 * @swagger
 * /admin/order-statuses/{id}/restore:
 *   post:
 *     tags: [OrderStatuses]
 *     summary: Restaurar un estado de pedido archivado
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Estado restaurado
 *       404:
 *         description: Estado no encontrado
 */
router.post(
  '/order-statuses/:id/restore',
  validate(orderStatusParamsSchema, 'params'),
  asyncHandler(orderStatusController.restoreOrderStatus),
);

/**
 * @swagger
 * /admin/reports/products-by-units/best-selling:
 *   get:
 *     tags: [Reports]
 *     summary: Productos mas vendidos por unidades (excluye pedidos cancelados)
 *     description: >-
 *       Ranking de unidades vendidas de mayor a menor. Difiere de
 *       /orders/stats/top-products, que ordena por facturacion: un producto
 *       caro con una unidad queda por debajo de uno barato con cincuenta.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *     responses:
 *       200:
 *         description: Ranking paginado de unidades vendidas
 *       400:
 *         description: Parametros de consulta invalidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/products-by-units/best-selling',
  validate(reportQuerySchema, 'query'),
  asyncHandler(reportController.getBestSellingProducts)
);

/**
 * @swagger
 * /admin/reports/products-by-units/least-selling:
 *   get:
 *     tags: [Reports]
 *     summary: Productos menos vendidos por unidades (excluye pedidos cancelados)
 *     description: >-
 *       Ranking de unidades vendidas de menor a mayor. Usa el mismo criterio de
 *       venta valida que el reporte de mas vendidos, asi que los dos rankings son
 *       complementarios. Los productos nunca vendidos aparecen primero con 0.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *     responses:
 *       200:
 *         description: Ranking paginado de unidades vendidas
 *       400:
 *         description: Parametros de consulta invalidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/products-by-units/least-selling',
  validate(reportQuerySchema, 'query'),
  asyncHandler(reportController.getLeastSellingProducts)
);

// ── Reports: Branches (Sucursales) ─────────────────────────────────────

/**
 * @swagger
 * /admin/reports/branches/sales:
 *   get:
 *     tags: [Reports]
 *     summary: Ventas agregadas por sucursal (pedidos, facturación, ticket promedio)
 *     description: >-
 *       Agrupa los pedidos válidos (todo excepto Cancelado) por sucursal.
 *       Acepta el mismo filtro de período que el gráfico de facturación
 *       (period/day/week/month). Incluye sucursales inactivas o con borrado
 *       lógico si tienen ventas en el período.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         schema: { type: string, example: "2026-10" }
 *       - in: query
 *         name: week
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *     responses:
 *       200:
 *         description: Ventas por sucursal con totales
 *       400:
 *         description: Parametros de consulta invalidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/branches/sales',
  validate(salesByBranchQuerySchema, 'query'),
  asyncHandler(branchReportController.getSalesByBranch),
);

/**
 * @swagger
 * /admin/reports/branches/products:
 *   get:
 *     tags: [Reports]
 *     summary: Productos vendidos por sucursal (unidades y facturación)
 *     description: >-
 *       Con branchId devuelve el ranking de productos de esa sucursal
 *       (paginado, ordenado por unidades). Sin branchId devuelve la
 *       comparativa sucursal x producto (solo combos con ventas).
 *       Usa el mismo criterio de venta válida que el resto de reportes.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: branchId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         schema: { type: string, example: "2026-10" }
 *       - in: query
 *         name: week
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *     responses:
 *       200:
 *         description: Productos por sucursal (paginado)
 *       400:
 *         description: Parametros de consulta invalidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/branches/products',
  validate(productsByBranchQuerySchema, 'query'),
  asyncHandler(branchReportController.getProductsByBranch),
);

/**
 * @swagger
 * /admin/reports/branches/orders-attended:
 *   get:
 *     tags: [Reports]
 *     summary: Cantidad de pedidos atendidos (Entregado) por sucursal
 *     description: >-
 *       Solo cuenta pedidos en estado Entregado, con desglose por sucursal.
 *       Acepta el mismo filtro de período que el resto de reportes.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         schema: { type: string, example: "2026-10" }
 *       - in: query
 *         name: week
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *     responses:
 *       200:
 *         description: Total de atendidos con desglose por sucursal
 *       400:
 *         description: Parametros de consulta invalidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/branches/orders-attended',
  validate(attendedOrdersQuerySchema, 'query'),
  asyncHandler(branchReportController.getAttendedOrders),
);

// ── Reports: Promotions ────────────────────────────────────────────────

/**
 * @swagger
 * /admin/reports/promotions/more-used:
 *   get:
 *     tags: [Reports]
 *     summary: Promociones más utilizadas (ranking por cantidad de pedidos)
 *     description: >
 *       Ranking de promociones ordenadas por cantidad de pedidos válidos a los
 *       que se aplicó efectivamente la promoción (`order_promotions`). Incluye
 *       las unidades alcanzadas por ese descuento. No infiere el uso desde los
 *       productos del pedido. Acepta el mismo filtro de período que el gráfico
 *       de facturación (period/day/week/month) y paginación.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         schema: { type: string, example: "2026-10" }
 *       - in: query
 *         name: week
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *     responses:
 *       200:
 *         description: Ranking paginado de promociones más usadas
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/promotions/more-used',
  validate(promotionsMoreUsedQuerySchema, 'query'),
  asyncHandler(promotionReportController.getMoreUsedPromotions),
);

/**
 * @swagger
 * /admin/reports/promotions/least-used:
 *   get:
 *     tags: [Reports]
 *     summary: Promociones menos elegidas (ranking ascendente por cantidad de pedidos)
 *     description: >
 *       Ranking de promociones ordenadas ascendentemente por cantidad de pedidos válidos
 *       a los que se aplicó la promoción. Incluye promociones activas con 0 usos.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: branchId
 *         schema: { type: string, format: uuid }
 *         description: UUID de la sucursal para filtrar pedidos (opcional)
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         schema: { type: string, example: "2026-10" }
 *       - in: query
 *         name: week
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *     responses:
 *       200:
 *         description: Ranking paginado de promociones menos usadas
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/promotions/least-used',
  validate(promotionsLeastUsedQuerySchema, 'query'),
  asyncHandler(promotionReportController.getLeastUsedPromotions),
);

/**
 * @swagger
 * /admin/reports/promotions/top-revenue:
 *   get:
 *     tags: [Reports]
 *     summary: Promociones de mayor ingreso (facturación generada)
 *     description: >
 *       Ranking de promociones ordenadas descendentemente por la facturación generada
 *       en pedidos donde se aplicó cada promoción (bruta, neta y descuentos).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: branchId
 *         schema: { type: string, format: uuid }
 *         description: UUID de la sucursal para filtrar pedidos (opcional)
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         schema: { type: string, example: "2026-10" }
 *       - in: query
 *         name: week
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *     responses:
 *       200:
 *         description: Ranking paginado de promociones por facturación
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/promotions/top-revenue',
  validate(promotionsTopRevenueQuerySchema, 'query'),
  asyncHandler(promotionReportController.getTopRevenuePromotions),
);

/**
 * @swagger
 * /admin/reports/promotions/sales-impact:
 *   get:
 *     tags: [Reports]
 *     summary: Impacto sobre las ventas de una promoción
 *     description: >
 *       Métricas de impacto de una promoción específica (o agregado de todas
 *       las promociones si no se filtra). El descuento se toma de
 *       `order_promotions`, por lo que no atribuye a una promo los descuentos de
 *       otras promos del mismo pedido. Incluye: pedidos con la promo, total
 *       bruto, descuento total, total neto y % de impacto. Filtra por
 *       promotionId (opcional) y período.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: promotionId
 *         schema: { type: string, format: uuid }
 *         description: UUID de la promoción a analizar (opcional, sin él = todas)
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *       - in: query
 *         name: month
 *         schema: { type: string, example: "2026-10" }
 *       - in: query
 *         name: week
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *     responses:
 *       200:
 *         description: Métricas de impacto de la promoción
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/promotions/sales-impact',
  validate(promotionSalesImpactQuerySchema, 'query'),
  asyncHandler(promotionReportController.getPromotionSalesImpact),
);

/**
 * @swagger
 * /admin/reports/orders/by-branch:
 *   get:
 *     tags: [Reports]
 *     summary: Pedidos por sucursal (conteo, facturación, ticket promedio)
 *     description: >
 *       Ranking de sucursales por facturación de pedidos válidos (no cancelados).
 *       Filtrable por período (day/week/month) y sucursal opcional.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *       - in: query
 *         name: branchId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filtrar por sucursal
 *     responses:
 *       200:
 *         description: Pedidos por sucursal
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       branchId: { type: string, format: uuid }
 *                       branchName: { type: string }
 *                       ordersCount: { type: integer }
 *                       revenue: { type: integer }
 *                       averageTicket: { type: integer }
 *                 totals:
 *                   type: object
 *                   properties:
 *                     ordersCount: { type: integer }
 *                     revenue: { type: integer }
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/orders/by-branch',
  validate(ordersByBranchQuerySchema, 'query'),
  asyncHandler(ordersReportController.getOrdersByBranchController),
);

/**
 * @swagger
 * /admin/reports/orders/by-status:
 *   get:
 *     tags: [Reports]
 *     summary: Pedidos por estado
 *     description: >
 *       Conteo y porcentaje de pedidos por cada estado. No paginación.
 *       Filtrable por período.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *     responses:
 *       200:
 *         description: Pedidos por estado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       status: { type: string }
 *                       count: { type: integer }
 *                       percentage: { type: number }
 *                 totals:
 *                   type: object
 *                   properties:
 *                     ordersCount: { type: integer }
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/orders/by-status',
  validate(ordersByStatusQuerySchema, 'query'),
  asyncHandler(ordersReportController.getOrdersByStatusController),
);

/**
 * @swagger
 * /admin/reports/orders/by-day:
 *   get:
 *     tags: [Reports]
 *     summary: Pedidos por día
 *     description: >
 *       Cantidad de pedidos agrupados por día calendario en la zona
 *       America/Argentina/Buenos_Aires. Incluye todos los pedidos (también
 *       cancelados) y rellena con 0 los días sin actividad. Sin `period`
 *       devuelve el mes actual.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *       - in: query
 *         name: branchId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filtrar por sucursal
 *     responses:
 *       200:
 *         description: Pedidos por día
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       date: { type: string, format: date }
 *                       ordersCount: { type: integer }
 *                 totals:
 *                   type: object
 *                   properties:
 *                     ordersCount: { type: integer }
 *                     days: { type: integer }
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/orders/by-day',
  validate(ordersByDayQuerySchema, 'query'),
  asyncHandler(ordersReportController.getOrdersByDayController),
);

/**
 * @swagger
 * /admin/reports/orders/avg-delivery-time:
 *   get:
 *     tags: [Reports]
 *     summary: Tiempo promedio de entrega
 *     description: >
 *       Calcula la diferencia entre creationDate y el primer status_histories con status='Entregado'.
 *       Opcional branchId para filtrar por sucursal.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *       - in: query
 *         name: branchId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filtrar por sucursal
 *     responses:
 *       200:
 *         description: Tiempo promedio de entrega
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 avgSeconds: { type: integer }
 *                 avgFormatted: { type: string }
 *                 ordersCount: { type: integer }
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/orders/avg-delivery-time',
  validate(avgDeliveryTimeQuerySchema, 'query'),
  asyncHandler(ordersReportController.getAvgDeliveryTimeController),
);

/**
 * @swagger
 * /admin/reports/orders/status-times:
 *   get:
 *     tags: [Reports]
 *     summary: Tiempos promedio entre cambios de estado de pedidos
 *     description: >
 *       Calcula el promedio por transición de estado y el promedio
 *       Confirmado → Entregado. Sólo incluye pedidos entregados y filtra el
 *       período por la fecha de entrega. Devuelve el alcance seleccionado, la
 *       comparativa de cada sucursal y el total ponderado.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *       - in: query
 *         name: branchId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filtrar el alcance por sucursal
 *     responses:
 *       200:
 *         description: Tiempos promedio por estado y por sucursal
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 scope:
 *                   type: object
 *                   properties:
 *                     branchId: { type: string, format: uuid, nullable: true }
 *                     branchName: { type: string }
 *                     ordersCount: { type: integer }
 *                     stages:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           fromStatus: { type: string }
 *                           toStatus: { type: string }
 *                           avgSeconds: { type: integer }
 *                           avgMinutes: { type: number }
 *                           avgFormatted: { type: string }
 *                           ordersCount: { type: integer }
 *                     confirmedToDelivered:
 *                       type: object
 *                       properties:
 *                         avgSeconds: { type: integer }
 *                         avgMinutes: { type: number }
 *                         avgFormatted: { type: string }
 *                         ordersCount: { type: integer }
 *                 branches:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       branchId: { type: string, format: uuid }
 *                       branchName: { type: string }
 *                       ordersCount: { type: integer }
 *                       confirmedToDelivered:
 *                         type: object
 *                         properties:
 *                           avgSeconds: { type: integer }
 *                           avgMinutes: { type: number }
 *                           avgFormatted: { type: string }
 *                           ordersCount: { type: integer }
 *                 totals:
 *                   type: object
 *                   properties:
 *                     branchName: { type: string }
 *                     ordersCount: { type: integer }
 *                     confirmedToDelivered:
 *                       type: object
 *                       properties:
 *                         avgSeconds: { type: integer }
 *                         avgMinutes: { type: number }
 *                         avgFormatted: { type: string }
 *                         ordersCount: { type: integer }
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/orders/status-times',
  validate(orderStatusTimesQuerySchema, 'query'),
  asyncHandler(ordersReportController.getOrderStatusTimesController),
);

/**
 * @swagger
 * /admin/reports/orders/cancelled:
 *   get:
 *     tags: [Reports]
 *     summary: Pedidos cancelados
 *     description: >
 *       Lista paginada de pedidos cancelados con detalles básicos.
 *       Filtrable por período y sucursal.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *       - in: query
 *         name: branchId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filtrar por sucursal
 *     responses:
 *       200:
 *         description: Pedidos cancelados
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       orderId: { type: string, format: uuid }
 *                       date: { type: string, format: date-time }
 *                       branchName: { type: string }
 *                       total: { type: integer }
 *                       cancellationReason:
 *                         type: string
 *                         minLength: 15
 *                         maxLength: 250
 *                         description: >-
 *                           Motivo registrado al cancelar. Nunca es null: los
 *                           pedidos cancelados antes de esta funcionalidad
 *                           devuelven "Sin motivo registrado".
 *                         example: El cliente pidió cancelar por demora
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page: { type: integer }
 *                     limit: { type: integer }
 *                     total: { type: integer }
 *                     totalPages: { type: integer }
 *                 totals:
 *                   type: object
 *                   properties:
 *                     count: { type: integer }
 *                     revenueLost: { type: integer }
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/orders/cancelled',
  validate(cancelledOrdersQuerySchema, 'query'),
  asyncHandler(ordersReportController.getCancelledOrdersController),
);

/**
 * @swagger
 * /admin/reports/customers/overview:
 *   get:
 *     tags: [Reports]
 *     summary: Métricas generales de clientes registrados
 *     description: >
 *       Ticket promedio, gasto promedio por cliente, frecuencia de compra,
 *       distribución de pedidos por cliente y comparación nuevos vs. recurrentes.
 *       Sólo considera clientes con rol usuario y pedidos válidos (no cancelados).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *     responses:
 *       200:
 *         description: Métricas de clientes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 scope:
 *                   type: object
 *                   properties:
 *                     ordersCount: { type: integer }
 *                     customersCount: { type: integer }
 *                     revenue: { type: integer }
 *                 ticket:
 *                   type: object
 *                   properties:
 *                     averagePerOrder: { type: integer }
 *                     averagePerCustomer: { type: integer }
 *                 frequency:
 *                   type: object
 *                   properties:
 *                     ordersPerCustomer: { type: number }
 *                     weeklyRate: { type: number, nullable: true }
 *                     monthlyRate: { type: number, nullable: true }
 *                     distribution:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           label: { type: string }
 *                           customers: { type: integer }
 *                           percentage: { type: number }
 *                 newVsRecurring:
 *                   type: object
 *                   properties:
 *                     new:
 *                       type: object
 *                       properties:
 *                         ordersCount: { type: integer }
 *                         customersCount: { type: integer }
 *                         revenue: { type: integer }
 *                         ordersPercentage: { type: number }
 *                         revenuePercentage: { type: number }
 *                     recurring:
 *                       type: object
 *                       properties:
 *                         ordersCount: { type: integer }
 *                         customersCount: { type: integer }
 *                         revenue: { type: integer }
 *                         ordersPercentage: { type: number }
 *                         revenuePercentage: { type: number }
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/customers/overview',
  validate(customersOverviewQuerySchema, 'query'),
  asyncHandler(customersReportController.getCustomersOverviewController),
);

/**
 * @swagger
 * /admin/reports/customers/top:
 *   get:
 *     tags: [Reports]
 *     summary: Ranking histórico de mejores clientes
 *     description: >
 *       Top 10 o 20 clientes registrados por gasto total histórico. No aplica
 *       filtro de período. Excluye pedidos cancelados, invitados y administradores.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           enum: [10, 20]
 *           default: 10
 *         description: Cantidad de clientes a devolver
 *     responses:
 *       200:
 *         description: Ranking de clientes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       rank: { type: integer }
 *                       userId: { type: string, format: uuid }
 *                       name: { type: string }
 *                       email: { type: string }
 *                       ordersCount: { type: integer }
 *                       totalSpent: { type: integer }
 *                       averageTicket: { type: integer }
 *                       lastOrderDate: { type: string, format: date-time }
 *                 totals:
 *                   type: object
 *                   properties:
 *                     customersCount: { type: integer }
 *                     revenue: { type: integer }
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/customers/top',
  validate(topCustomersQuerySchema, 'query'),
  asyncHandler(customersReportController.getTopCustomersController),
);

/**
 * @swagger
 * /admin/reports/customers/activity:
 *   get:
 *     tags: [Reports]
 *     summary: Días y horarios con más pedidos de clientes
 *     description: >
 *       Distribución global de pedidos válidos de clientes registrados por día
 *       de la semana y hora, en zona horaria America/Argentina/Buenos_Aires.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *     responses:
 *       200:
 *         description: Actividad por día y hora
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 scope:
 *                   type: object
 *                   properties:
 *                     ordersCount: { type: integer }
 *                 byDay:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       dayOfWeek: { type: integer }
 *                       label: { type: string }
 *                       ordersCount: { type: integer }
 *                       percentage: { type: number }
 *                 byHour:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       hour: { type: integer }
 *                       label: { type: string }
 *                       ordersCount: { type: integer }
 *                       percentage: { type: number }
 *                 peakDay:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     dayOfWeek: { type: integer }
 *                     label: { type: string }
 *                     ordersCount: { type: integer }
 *                 peakHour:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     hour: { type: integer }
 *                     label: { type: string }
 *                     ordersCount: { type: integer }
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/customers/activity',
  validate(customersActivityQuerySchema, 'query'),
  asyncHandler(customersReportController.getCustomersActivityController),
);

/**
 * @swagger
 * /admin/reports/customers/preferences:
 *   get:
 *     tags: [Reports]
 *     summary: Productos y categorías preferidos por clientes
 *     description: >
 *       Ranking de productos y categorías por unidades vendidas y facturación
 *       de líneas de pedido, considerando sólo clientes registrados y pedidos
 *       válidos dentro del período.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *         description: Período (day, week, month)
 *       - in: query
 *         name: month
 *         schema:
 *           type: string
 *           pattern: '^\d{4}-\d{2}$'
 *         description: Mes en formato YYYY-MM (requerido si period=month)
 *       - in: query
 *         name: week
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *         description: Número de semana (requerido si period=week)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 10
 *         description: Cantidad de productos/categorías a devolver
 *     responses:
 *       200:
 *         description: Preferencias de clientes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       productId: { type: string, format: uuid }
 *                       name: { type: string }
 *                       categoryName: { type: string }
 *                       unitsSold: { type: integer }
 *                       ordersCount: { type: integer }
 *                       revenue: { type: integer }
 *                       unitsPercentage: { type: number }
 *                 categories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       categoryId: { type: string, format: uuid, nullable: true }
 *                       name: { type: string }
 *                       unitsSold: { type: integer }
 *                       ordersCount: { type: integer }
 *                       revenue: { type: integer }
 *                       unitsPercentage: { type: number }
 *                 totals:
 *                   type: object
 *                   properties:
 *                     unitsSold: { type: integer }
 *                     ordersCount: { type: integer }
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/customers/preferences',
  validate(customersPreferencesQuerySchema, 'query'),
  asyncHandler(customersReportController.getCustomersPreferencesController),
);

/**
 * @swagger
 * /admin/reports/customers/inactive:
 *   get:
 *     tags: [Reports]
 *     summary: Clientes inactivos
 *     description: >
 *       Clientes registrados cuya última compra válida (o fecha de registro si
 *       nunca compraron) supera la cantidad de días indicada. Incluye desglose
 *       de clientes con historial y cuentas que nunca compraron.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 365
 *           default: 15
 *         description: Días de inactividad
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Número de página
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Resultados por página
 *     responses:
 *       200:
 *         description: Clientes inactivos
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 summary:
 *                   type: object
 *                   properties:
 *                     inactiveCount: { type: integer }
 *                     withHistory: { type: integer }
 *                     neverPurchased: { type: integer }
 *                     totalCustomers: { type: integer }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       userId: { type: string, format: uuid }
 *                       name: { type: string }
 *                       email: { type: string }
 *                       registeredAt: { type: string, format: date-time }
 *                       lastOrderDate: { type: string, format: date-time, nullable: true }
 *                       ordersCount: { type: integer }
 *                       totalSpent: { type: integer }
 *                       daysInactive: { type: integer }
 *                       neverPurchased: { type: boolean }
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page: { type: integer }
 *                     limit: { type: integer }
 *                     total: { type: integer }
 *                     totalPages: { type: integer }
 *       400:
 *         description: Parámetros de consulta inválidos
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente
 */
router.get(
  '/reports/customers/inactive',
  validate(inactiveCustomersQuerySchema, 'query'),
  asyncHandler(customersReportController.getInactiveCustomersController),
);

// ─── Stock por Sucursal ────────────────────────────────────────────────────
/**
 * @swagger
 * /admin/branches/{branchId}/stock:
 *   get:
 *     tags: [Stock]
 *     summary: Listar stock de productos en una sucursal
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: branchId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Listado de stock de productos
 *       403:
 *         description: Ámbito de sucursal no autorizado
 */
router.get(
  '/branches/:branchId/stock',
  validateBranchScope,
  validate(branchStockQuerySchema, 'query'),
  asyncHandler(branchStockController.listBranchStock),
);

/**
 * @swagger
 * /admin/branches/{branchId}/stock/{productId}:
 *   put:
 *     tags: [Stock]
 *     summary: Actualizar existencia y disponibilidad de un producto en la sucursal
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: branchId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               stock: { type: integer, minimum: 0 }
 *               isAvailable: { type: boolean }
 *     responses:
 *       200:
 *         description: Stock actualizado
 *       403:
 *         description: Ámbito no autorizado
 */
router.put(
  '/branches/:branchId/stock/:productId',
  validateBranchScope,
  validate(updateBranchStockSchema),
  asyncHandler(branchStockController.updateBranchStock),
);

// ─── Ingredientes ─────────────────────────────────────────────────────────
/**
 * @swagger
 * /admin/ingredients:
 *   get:
 *     tags: [Ingredients]
 *     summary: Listar todos los ingredientes del catálogo
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: isActive
 *         schema: { type: boolean }
 *     responses:
 *       200:
 *         description: Listado de ingredientes
 *   post:
 *     tags: [Ingredients]
 *     summary: Crear un nuevo ingrediente
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, unit]
 *             properties:
 *               name: { type: string }
 *               unit: { type: string, example: "gramos" }
 *               costPerUnit: { type: number }
 *     responses:
 *       201:
 *         description: Ingrediente creado
 */
router.get(
  '/ingredients',
  validate(ingredientQuerySchema, 'query'),
  asyncHandler(ingredientController.listIngredients),
);

router.post(
  '/ingredients',
  validate(createIngredientSchema),
  asyncHandler(ingredientController.createIngredient),
);

/**
 * @swagger
 * /admin/ingredients/{id}:
 *   get:
 *     tags: [Ingredients]
 *     summary: Obtener detalle de un ingrediente
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Detalle del ingrediente
 *       404:
 *         description: Ingrediente no encontrado
 *   put:
 *     tags: [Ingredients]
 *     summary: Actualizar un ingrediente
 *     security:
 *       - bearerAuth: []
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
 *               name: { type: string }
 *               unit: { type: string }
 *               costPerUnit: { type: number }
 *               isActive: { type: boolean }
 *     responses:
 *       200:
 *         description: Ingrediente actualizado
 *   delete:
 *     tags: [Ingredients]
 *     summary: Eliminar un ingrediente (soft delete)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Ingrediente eliminado
 */
router.get(
  '/ingredients/:id',
  validate(ingredientParamsSchema, 'params'),
  asyncHandler(ingredientController.getIngredient),
);

/**
 * @swagger
 * /admin/ingredients/{id}/products:
 *   get:
 *     tags: [Ingredients]
 *     summary: Listar productos que usan este ingrediente en su receta
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Lista de productos asociados
 */
router.get(
  '/ingredients/:id/products',
  validate(ingredientParamsSchema, 'params'),
  asyncHandler(ingredientController.listIngredientProducts),
);

router.put(
  '/ingredients/:id',
  validate(ingredientParamsSchema, 'params'),
  validate(updateIngredientSchema),
  asyncHandler(ingredientController.updateIngredient),
);

router.delete(
  '/ingredients/:id',
  validate(ingredientParamsSchema, 'params'),
  asyncHandler(ingredientController.removeIngredient),
);

// ─── Stock de ingredientes por sucursal ──────────────────────────────────
/**
 * @swagger
 * /admin/branches/{branchId}/ingredients:
 *   get:
 *     tags: [Stock]
 *     summary: Listar stock de ingredientes por sucursal
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: branchId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Stock de ingredientes
 *       403:
 *         description: Ámbito no autorizado
 */
router.get(
  '/branches/:branchId/ingredients',
  validateBranchScope,
  validate(branchIngredientQuerySchema, 'query'),
  asyncHandler(branchStockController.listBranchIngredients),
);

/**
 * @swagger
 * /admin/branches/{branchId}/ingredients/{ingredientId}:
 *   put:
 *     tags: [Stock]
 *     summary: Actualizar cantidad de stock y nivel mínimo de un ingrediente
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: branchId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: path
 *         name: ingredientId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               stock: { type: number, minimum: 0 }
 *               minStock: { type: number, minimum: 0 }
 *     responses:
 *       200:
 *         description: Stock de ingrediente actualizado
 *       403:
 *         description: Ámbito no autorizado
 */
router.put(
  '/branches/:branchId/ingredients/:ingredientId',
  validateBranchScope,
  validate(branchIngredientParamsSchema, 'params'),
  validate(updateBranchIngredientSchema),
  asyncHandler(branchStockController.updateBranchIngredient),
);

// Parámetros y Configuración Global del Sistema
/**
 * @swagger
 * /admin/settings:
 *   get:
 *     tags: [Settings]
 *     summary: Obtener todos los parámetros de configuración administrativa
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Parámetros del sistema
 *   put:
 *     tags: [Settings]
 *     summary: Actualizar parámetros del sistema en caliente
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deliveryFee: { type: number }
 *               freeDeliveryThreshold: { type: number }
 *               minOrderAmount: { type: number }
 *               maxOrderAmount: { type: number }
 *               maxDeliveryDistanceKm: { type: number }
 *               storePaused: { type: boolean }
 *               promotionsStackable: { type: boolean }
 *               birthdayDiscountPercent: { type: number }
 *               birthdayBenefitEnabled: { type: boolean }
 *     responses:
 *       200:
 *         description: Parámetros actualizados y difundidos por WebSockets
 */
router.get('/settings', asyncHandler(settingsController.getAdminSettings));
router.put('/settings', validate(updateSettingsSchema), asyncHandler(settingsController.updateAdminSettings));

// Gestión de Cupones de Descuento
/**
 * @swagger
 * /admin/coupons:
 *   get:
 *     tags: [Coupons]
 *     summary: Listar cupones de descuento (Administración)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Listado de cupones
 *   post:
 *     tags: [Coupons]
 *     summary: Crear un nuevo cupón de descuento
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, discountType, discountValue]
 *             properties:
 *               code: { type: string, example: "VERANO2026" }
 *               discountType: { type: string, enum: [percentage, fixed] }
 *               discountValue: { type: number, example: 15 }
 *               minOrderAmount: { type: number, nullable: true }
 *               maxUses: { type: integer, nullable: true }
 *               validFrom: { type: string, format: date-time, nullable: true }
 *               validUntil: { type: string, format: date-time, nullable: true }
 *               isActive: { type: boolean, default: true }
 *     responses:
 *       201:
 *         description: Cupón creado
 */
router.get('/coupons', asyncHandler(couponController.listAdminCoupons));
router.post('/coupons', asyncHandler(couponController.createAdminCoupon));

/**
 * @swagger
 * /admin/coupons/{id}:
 *   get:
 *     tags: [Coupons]
 *     summary: Obtener detalle de un cupón
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Detalle del cupón
 *       404:
 *         description: Cupón no encontrado
 *   put:
 *     tags: [Coupons]
 *     summary: Actualizar un cupón
 *     security:
 *       - bearerAuth: []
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
 *               code: { type: string }
 *               discountType: { type: string, enum: [percentage, fixed] }
 *               discountValue: { type: number }
 *               minOrderAmount: { type: number, nullable: true }
 *               maxUses: { type: integer, nullable: true }
 *               validFrom: { type: string, format: date-time, nullable: true }
 *               validUntil: { type: string, format: date-time, nullable: true }
 *               isActive: { type: boolean }
 *     responses:
 *       200:
 *         description: Cupón actualizado
 *   delete:
 *     tags: [Coupons]
 *     summary: Eliminar un cupón
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Cupón eliminado
 */
router.get('/coupons/:id', asyncHandler(couponController.getAdminCoupon));
router.put('/coupons/:id', asyncHandler(couponController.updateAdminCoupon));

/**
 * @swagger
 * /admin/coupons/{id}/toggle:
 *   patch:
 *     tags: [Coupons]
 *     summary: Activar o pausar un cupón de descuento
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Estado del cupón alternado
 */
router.patch('/coupons/:id/toggle', asyncHandler(couponController.toggleAdminCoupon));
router.delete('/coupons/:id', asyncHandler(couponController.deleteAdminCoupon));

export default router;