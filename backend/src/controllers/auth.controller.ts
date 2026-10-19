import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { generateTokens } from '../utils/jwt';
import { AuthRequest } from '../middlewares/auth.middleware';
import crypto from 'crypto';
import { sendPasswordRecoveryEmail } from '../services/mailer.service';

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000
    });

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
}

export const register = async (req: Request, res: Response) => {
    const { first_name, last_name, phone, email, password, street, number, city, postalCode, apartment, instructions, latitude, longitude, birth_date } = req.body;

    const newUser = await authService.createUser({ first_name, last_name, phone, email, password, street, number, city, postalCode, apartment, instructions, latitude, longitude, birth_date });

    const { accessToken, refreshToken } = generateTokens({ id: newUser.id, rol: newUser.role?.name ?? 'usuario' });

    setAuthCookies(res, accessToken, refreshToken);

    return res.status(201).json({
        id: newUser.id,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        phone: newUser.phone,
        email: newUser.email,
        rol: newUser.role?.name ?? 'usuario',
        roleId: newUser.roleId,
        branchId: newUser.branchId,
        birth_date: newUser.birth_date,
        bio: newUser.bio,
        avatar_url: newUser.avatar_url,
        createdAt: newUser.createdAt,
        updatedAt: newUser.updatedAt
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
        phone: user.phone,
        email: user.email,
        rol: user.role?.name ?? 'usuario',
        roleId: user.roleId,
        branchId: user.branchId,
        birth_date: user.birth_date,
        bio: user.bio,
        avatar_url: user.avatar_url,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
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
        birth_date: user.birth_date,
        bio: user.bio,
        avatar_url: user.avatar_url,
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
    if (!user.isActive) {
        res.clearCookie('accessToken');
        res.clearCookie('refreshToken');
        return res.status(401).json({ error: { code: 'ACCOUNT_DISABLED', message: 'Tu cuenta ha sido desactivada.' } });
    }

    const tokens = generateTokens({ id: payload.id, rol: user.role?.name ?? 'usuario' });

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    return res.json({ message: 'Token de acceso renovado exitosamente.' });
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
    const userId = res.locals.user.id;
    const user = await authService.updateProfile(userId, req.body);
    if (!user) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Usuario no encontrado.' } });
    }
    return res.json({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
        email: user.email,
        rol: user.role?.name ?? 'usuario',
        roleId: user.roleId,
        branchId: user.branchId,
        birth_date: user.birth_date,
        bio: user.bio,
        avatar_url: user.avatar_url,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
    });
};

export const changePassword = async (req: AuthRequest, res: Response) => {
    const userId = res.locals.user.id;
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(userId, currentPassword, newPassword);
    return res.json({ message: 'Contraseña actualizada exitosamente.' });
};

export const deleteAccount = async (req: AuthRequest, res: Response) => {
    const userId = res.locals.user.id;
    await authService.deleteOwnAccount(userId);
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    return res.json({ message: 'Cuenta eliminada exitosamente.' });
};

export const forgotPassword = async (req: Request, res: Response) => {
    const { email } = req.body;
    
    // Generar un token aleatorio
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    // Guardarlo en BD si el usuario existe
    const user = await authService.setResetToken(email, resetToken, resetTokenExpiry);

    if (user) {
        // Enviar correo
        const resetLink = `${req.protocol}://${req.get('host')}/reset-password?token=${resetToken}`;
        // Nota: en producción req.get('host') podría apuntar a la API en lugar del frontend, 
        // lo ideal es leer desde una variable de entorno FRONTEND_URL.
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const finalResetLink = `${frontendUrl}/reset-password?token=${resetToken}`;
        await sendPasswordRecoveryEmail(email, finalResetLink);
    }

    // Siempre devolvemos el mismo mensaje por seguridad (evitar enumeración de correos)
    return res.json({ message: 'Si el correo está registrado, recibirás un enlace de recuperación.' });
};

export const resetPassword = async (req: Request, res: Response) => {
    const { token, password } = req.body;

    if (!token || !password) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Token y contraseña son requeridos.' } });
    }

    await authService.resetPasswordWithToken(token, password);

    return res.json({ message: 'Contraseña restablecida exitosamente. Ya puedes iniciar sesión.' });
};

export const getSocketToken = async (req: AuthRequest, res: Response) => {
    const user = req.user;
    if (!user) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No autenticado.' } });
    }
    const { accessToken } = generateTokens({ id: user.id, rol: user.rol });
    return res.json({ token: accessToken, user });
};
