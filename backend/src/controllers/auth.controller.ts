import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { generateTokens } from '../utils/jwt';
import { AuthRequest } from '../middlewares/auth.middleware';

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000
    });

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
}

export const register = async (req: Request, res: Response) => {
    const { first_name, last_name, phone, email, password } = req.body;

    const newUser = await authService.createUser({ first_name, last_name, phone, email, password });

    const { accessToken, refreshToken } = generateTokens({ id: newUser.id, rol: newUser.role?.name ?? 'usuario' });

    setAuthCookies(res, accessToken, refreshToken);

    return res.status(201).json({
        id: newUser.id,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        email: newUser.email,
        rol: newUser.role?.name ?? 'usuario',
        roleId: newUser.roleId,
        branchId: newUser.branchId
    });
};

export const login = async (_req: Request, res: Response) => {
    // El middleware se encargó de verificar login y setear req.locals.user
    const user = res.locals.user;

    const { accessToken, refreshToken } = generateTokens({ id: user.id, rol: user.role?.name ?? 'usuario' });

    setAuthCookies(res, accessToken, refreshToken);

    return res.json({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        rol: user.role?.name ?? 'usuario',
        roleId: user.roleId,
        branchId: user.branchId
    });
};

export const logout = async (_req: Request, res: Response) => {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    return res.json({ message: 'Sesión finalizada exitosamente.' });
};

export const me = async (_req: AuthRequest, res: Response) => {
    // El middleware garantizó que el usuario existe
    const user = res.locals.user;

    return res.json({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
        email: user.email,
        rol: user.role?.name ?? 'usuario',
        roleId: user.roleId,
        branchId: user.branchId,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
    });
};

export const refresh = async (_req: Request, res: Response) => {
    const payload = res.locals.payload;

    const user = await authService.findUserByIdWithoutPassword(payload.id);
    if (!user) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Usuario no encontrado.' } });
    }

    const tokens = generateTokens({ id: payload.id, rol: user.role?.name ?? 'usuario' });

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    return res.json({ message: 'Token de acceso renovado exitosamente.' });
};
