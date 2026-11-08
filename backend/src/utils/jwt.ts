import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export const generateTokens = (user: { id: string; rol: string }) => {
    const accessToken = jwt.sign(
        { id: user.id, rol: user.rol },
        env.jwtSecret,
        { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
        { id: user.id, rol: user.rol },
        env.jwtRefreshSecret,
        { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string) => {
    return jwt.verify(token, env.jwtSecret) as { id: string; rol: string };
};

export const verifyRefreshToken = (token: string) => {
    return jwt.verify(token, env.jwtRefreshSecret) as { id: string; rol: string };
};
