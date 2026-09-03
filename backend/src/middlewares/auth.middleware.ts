import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';

export interface AuthRequest extends Request {
    user?: { id: string; rol: string };
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const token = req.cookies?.accessToken;

        if (!token) {
            return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Token no encontrado en cookies.' } });
        }

        const payload = verifyAccessToken(token);
        req.user = payload;
        next();
    } catch (error) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Token inválido o expirado.' } });
    }
};

export const requireRole = (roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes(req.user.rol)) {
            return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Mala gestión de permisos para tu rol.' } });
        }
        next();
    };
};
