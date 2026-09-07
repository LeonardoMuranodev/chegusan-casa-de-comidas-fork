import { Router } from 'express';
import { login, logout, me, refresh, register } from '../controllers/auth.controller';
import { requireAuth, checkDuplicateEmail, verifyLoginCredentials, requireRefreshToken, checkUserExistsById } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { loginSchema, registerSchema } from '../schemas/auth.schema';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registrar un nuevo usuario
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, lastName, phone, email, password]
 *             properties:
 *               name: { type: string, minLength: 3 }
 *               lastName: { type: string, minLength: 3 }
 *               phone: { type: string, minLength: 6 }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 5 }
 *     responses:
 *       201:
 *         description: Usuario registrado exitosamente
 *       400:
 *         description: Error de validacion o email ya registrado
 */
router.post('/register', validate(registerSchema), asyncHandler(checkDuplicateEmail), asyncHandler(register));

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Iniciar sesión
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Login exitoso, devuelve tokens y datos del usuario
 *       401:
 *         description: Credenciales invalidas
 */
router.post('/login', validate(loginSchema), asyncHandler(verifyLoginCredentials), asyncHandler(login));

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Cerrar sesión (invalida el token)
 *     responses:
 *       200:
 *         description: Logout exitoso
 */
router.post('/logout', asyncHandler(logout));

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Renovar el accessToken usando el refreshToken
 *     responses:
 *       200:
 *         description: Token renovado exitosamente
 *       401:
 *         description: Refresh token invalido o expirado
 */
router.post('/refresh', asyncHandler(requireRefreshToken), asyncHandler(refresh));

/**
 * @swagger
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Obtener datos del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Datos devueltos exitosamente
 *       401:
 *         description: No autorizado
 *       404:
 *         description: Usuario no encontrado
 */
router.get('/me', requireAuth, asyncHandler(checkUserExistsById), asyncHandler(me));

export default router;
