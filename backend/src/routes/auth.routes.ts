import { Router } from 'express';
import { login, logout, me, refresh, register, forgotPassword, resetPassword, getSocketToken } from '../controllers/auth.controller';
import { requireAuth, checkDuplicateEmail, verifyLoginCredentials, requireRefreshToken, checkUserExistsById, type AuthRequest } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { loginSchema, registerSchema, updateProfileSchema, changePasswordSchema } from '../schemas/auth.schema';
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

router.get('/socket-token', requireAuth, asyncHandler(getSocketToken));

/**
 * @swagger
 * /auth/profile:
 *   patch:
 *     tags: [Auth]
 *     summary: Actualizar perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil actualizado exitosamente
 */
router.patch('/profile', requireAuth, asyncHandler(checkUserExistsById), validate(updateProfileSchema), asyncHandler((req, res) => import('../controllers/auth.controller').then(c => c.updateProfile(req as AuthRequest, res))));

/**
 * @swagger
 * /auth/password:
 *   patch:
 *     tags: [Auth]
 *     summary: Cambiar contraseña del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Contraseña cambiada exitosamente
 */
router.patch('/password', requireAuth, asyncHandler(checkUserExistsById), validate(changePasswordSchema), asyncHandler((req, res) => import('../controllers/auth.controller').then(c => c.changePassword(req as AuthRequest, res))));

/**
 * @swagger
 * /auth/account:
 *   delete:
 *     tags: [Auth]
 *     summary: Eliminar cuenta del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cuenta eliminada
 */
router.delete('/account', requireAuth, asyncHandler(checkUserExistsById), asyncHandler((req, res) => import('../controllers/auth.controller').then(c => c.deleteAccount(req as AuthRequest, res))));

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Solicitar recuperación de contraseña
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Si el email existe, se envió el correo
 */
router.post('/forgot-password', asyncHandler(forgotPassword));

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Restablecer la contraseña con un token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password]
 *             properties:
 *               token: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Contraseña restablecida
 *       400:
 *         description: Token inválido o expirado
 */
router.post('/reset-password', asyncHandler(resetPassword));

export default router;
