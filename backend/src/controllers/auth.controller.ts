import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { User } from '../models/User';
import { loginSchema } from '../schemas/auth.schema';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import { AuthRequest } from '../middlewares/auth.middleware';

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = loginSchema.parse(req.body);

        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(401).json({ error: { message: 'Credenciales inválidas' } });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: { message: 'Credenciales inválidas' } });
        }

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
    } catch (err: any) {
        return res.status(400).json({ error: { message: err.errors || 'Error procesando solicitud' } });
    }
};

export const logout = (_req: Request, res: Response) => {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    return res.json({ message: 'Sesión finalizada exitosamente.' });
};

export const me = async (req: AuthRequest, res: Response) => {
    try {
        const authUser = req.user;
        if (!authUser) return res.status(401).json({ error: { message: 'Inautorizado' } });

        const user = await User.findByPk(authUser.id, { attributes: { exclude: ['password'] } });
        if (!user) return res.status(404).json({ error: { message: 'Usuario no encontrado' } });

        return res.json(user);
    } catch (err) {
        return res.status(500).json({ error: { message: 'Error interno del servidor' } });
    }
};

export const refresh = async (req: Request, res: Response) => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) return res.status(401).json({ error: { message: 'Refresh token ausente' } });

        const payload = verifyRefreshToken(refreshToken);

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
    } catch (err) {
        res.clearCookie('accessToken');
        res.clearCookie('refreshToken');
        return res.status(401).json({ error: { message: 'Refresh token expirado. Vuelva a iniciar sesión.' } });
    }
};
