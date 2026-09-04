import { Router } from 'express';
import { login, logout, me, refresh, register } from '../controllers/auth.controller';
import { requireAuth, checkDuplicateEmail, verifyLoginCredentials, requireRefreshToken, checkUserExistsById } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { loginSchema, registerSchema } from '../schemas/auth.schema';
import { asyncHandler } from '../utils/asyncHandler';
const router = Router();

router.post('/register', validate(registerSchema), asyncHandler(checkDuplicateEmail), asyncHandler(register));
router.post('/login', validate(loginSchema), asyncHandler(verifyLoginCredentials), asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.post('/refresh', asyncHandler(requireRefreshToken), asyncHandler(refresh));
router.get('/me', requireAuth, asyncHandler(checkUserExistsById), asyncHandler(me));

export default router;
