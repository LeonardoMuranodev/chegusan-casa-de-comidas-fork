import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, verifyRefreshToken } from '../utils/jwt';
import * as authService from '../services/auth.service';
import type { User } from '../models/User';

export interface AuthRequest extends Request {
    user?: { id: string; rol: string; branchId?: string };
    dbUser?: User;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const token = req.cookies?.accessToken;

        if (!token) {
            return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Token no encontrado en cookies.' } });
        }

        const payload = verifyAccessToken(token);
        const user = await authService.findUserByIdWithoutPassword(payload.id);
        if (!user) {
            return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Usuario no encontrado.' } });
        }
        if (!user.isActive) {
            return res.status(401).json({ error: { code: 'ACCOUNT_DISABLED', message: 'Tu cuenta ha sido desactivada.' } });
        }
        req.dbUser = user;
        req.user = { id: user.id, rol: user.role?.name ?? payload.rol, branchId: user.branchId };
        next();
    } catch {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Token inválido o expirado.' } });
    }
};

export const optionalAuth = (req: AuthRequest, _res: Response, next: NextFunction) => {
    try {
        const token =
            req.cookies?.accessToken ||
            (req.headers.authorization?.startsWith('Bearer ')
                ? req.headers.authorization.split(' ')[1]
                : undefined);
        if (token) {
            const payload = verifyAccessToken(token);
            req.user = payload;
        }
    } catch {
        // Si no hay token o falló verificación, continúa como invitado
    }
    next();
};

export const requireRole = (roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes(req.user.rol)) {
            return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Mala gestión de permisos para tu rol.' } });
        }
        next();
    };
};

export const checkDuplicateEmail = async (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body;
    const existingUser = await authService.findUserByEmailUnscoped(email);
    if (existingUser) {
        return res.status(409).json({ error: { code: 'EMAIL_ALREADY_EXISTS', message: 'Este correo ya está registrado' } });
    }
    next();
};

export const verifyLoginCredentials = async (req: Request, res: Response, next: NextFunction) => {
    const { email, password } = req.body;
    const user = await authService.findUserByEmail(email);
    if (!user) {
        return res.status(401).json({ error: { message: 'Credenciales inválidas' } });
    }
    if (!user.isActive) {
        return res.status(403).json({ error: { code: 'ACCOUNT_DISABLED', message: 'Tu cuenta ha sido desactivada.' } });
    }
    const isMatch = await authService.validateCredentials(password, user.password);
    if (!isMatch) {
        return res.status(401).json({ error: { message: 'Credenciales inválidas' } });
    }
    res.locals.user = user;
    next();
};

export const checkUserExistsById = async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: { message: 'Inautorizado' } });
    const user = await authService.findUserByIdWithoutPassword(req.user.id);
    if (!user) return res.status(404).json({ error: { message: 'Usuario no encontrado' } });
    res.locals.user = user;
    next();
};

export const requireRefreshToken = async (req: Request, res: Response, next: NextFunction) => {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) return res.status(401).json({ error: { message: 'Refresh token ausente' } });
    try {
        const payload = verifyRefreshToken(refreshToken);
        res.locals.payload = payload;
        next();
    } catch {
        res.clearCookie('accessToken');
        res.clearCookie('refreshToken');
        return res.status(401).json({ error: { message: 'Refresh token expirado. Vuelva a iniciar sesión.' } });
    }
};
