import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { createRoleSchema, roleParamsSchema, updateRoleSchema } from '../schemas/role.schema';
import {
  createUserSchema,
  updateUserSchema,
  userParamsSchema,
  userQuerySchema,
} from '../schemas/user.schema';
import { asyncHandler } from '../utils/asyncHandler';
import * as roleController from '../controllers/role.controller';
import * as userController from '../controllers/user.controller';
import * as promotionController from '../controllers/promotion.controller';
import {
  createPromotionSchema,
  promotionParamsSchema,
  promotionQuerySchema,
  updatePromotionSchema,
} from '../schemas/promotion.schema';

const router = Router();

// Todo el panel de administración exige sesión con rol administrador
router.use(requireAuth, requireRole(['administrador']));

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
 * /admin/users/{id}:
 *   patch:
 *     tags: [Users]
 *     summary: Actualizar parcialmente un usuario (nombre, rol, password, sucursal, etc.)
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
 *               first_name: { type: string, minLength: 3 }
 *               last_name: { type: string, minLength: 3 }
 *               phone: { type: string, minLength: 6 }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 5 }
 *               roleId: { type: string, format: uuid }
 *               branchId: { type: string, format: uuid, nullable: true }
 *     responses:
 *       200:
 *         description: Usuario actualizado
 *       400:
 *         description: Error de validacion, rol inexistente o ultimo administrador
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Usuario no encontrado
 *       409:
 *         description: Email ya registrado
 */
router.patch(
  '/users/:id',
  validate(userParamsSchema, 'params'),
  validate(updateUserSchema),
  asyncHandler(userController.updateUser),
);

/**
 * @swagger
 * /admin/users/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Eliminar fisicamente un usuario (con guardas)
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
 *       409:
 *         description: Usuario con pedidos asociados
 */
router.delete(
  '/users/:id',
  validate(userParamsSchema, 'params'),
  asyncHandler(userController.deleteUser),
);

/**
 * @swagger
 * /admin/roles:
 *   get:
 *     tags: [Roles]
 *     summary: Listar roles del sistema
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
 * /admin/roles:
 *   post:
 *     tags: [Roles]
 *     summary: Crear un nuevo rol (roles dinamicos)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 50 }
 *     responses:
 *       201:
 *         description: Rol creado
 *       403:
 *         description: Accion solo para administradores
 *       409:
 *         description: Ya existe un rol con ese nombre
 */
router.post('/roles', validate(createRoleSchema), asyncHandler(roleController.createRole));

/**
 * @swagger
 * /admin/roles/{id}:
 *   patch:
 *     tags: [Roles]
 *     summary: Renombrar un rol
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
 *             required: [name]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 50 }
 *     responses:
 *       200:
 *         description: Rol actualizado
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Rol no encontrado
 *       409:
 *         description: Ya existe un rol con ese nombre
 */
router.patch(
  '/roles/:id',
  validate(roleParamsSchema, 'params'),
  validate(updateRoleSchema),
  asyncHandler(roleController.updateRole),
);

/**
 * @swagger
 * /admin/roles/{id}:
 *   delete:
 *     tags: [Roles]
 *     summary: Eliminar un rol (con guardas)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Rol eliminado
 *       400:
 *         description: Rol de sistema no puede eliminarse
 *       403:
 *         description: Accion solo para administradores
 *       404:
 *         description: Rol no encontrado
 *       409:
 *         description: Rol asignado a usuarios
 */
router.delete(
  '/roles/:id',
  validate(roleParamsSchema, 'params'),
  asyncHandler(roleController.deleteRole),
);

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

export default router;