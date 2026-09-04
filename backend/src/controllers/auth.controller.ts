import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { generateTokens } from '../utils/jwt';
import { AuthRequest } from '../middlewares/auth.middleware';

export const register = async (req: Request, res: Response) => {
    const { first_name, last_name, phone, email, password } = req.body;

    const newUser = await authService.createUser({ first_name, last_name, phone, email, password });

    const { accessToken, refreshToken } = generateTokens({ id: newUser.id, rol: newUser.rol });

    // Set Cookies HTTP Only
    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000 // 15 mins
    });

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 dias
    });

    return res.status(201).json({
        id: newUser.id,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        email: newUser.email,
        rol: newUser.rol
    });
};

export const login = async (_req: Request, res: Response) => {
    // El middleware se encargó de verificar login y setear req.locals.user
    const user = res.locals.user;

    const { accessToken, refreshToken } = generateTokens({ id: user.id, rol: user.rol });

    // Set Cookies HTTP Only
    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000 // 15 mins
    });

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 dias
    });

    return res.json({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        rol: user.rol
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

    return res.json(user);
};

export const refresh = async (_req: Request, res: Response) => {
    const payload = res.locals.payload;

    // Rotar ambas llaves y refrescar duración en frontend
    const tokens = generateTokens({ id: payload.id, rol: payload.rol });

    res.cookie('accessToken', tokens.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000
    });

    res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.json({ message: 'Token de acceso renovado exitosamente.' });
};
