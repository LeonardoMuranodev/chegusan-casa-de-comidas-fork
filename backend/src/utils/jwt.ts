import jwt from 'jsonwebtoken';

const ACCESS_SECRET = process.env.JWT_SECRET || 'access123_very_secret';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh123_very_secret_too';

export const generateTokens = (user: { id: string; rol: string }) => {
    const accessToken = jwt.sign(
        { id: user.id, rol: user.rol },
        ACCESS_SECRET,
        { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
        { id: user.id, rol: user.rol },
        REFRESH_SECRET,
        { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string) => {
    return jwt.verify(token, ACCESS_SECRET) as { id: string; rol: string };
};

export const verifyRefreshToken = (token: string) => {
    return jwt.verify(token, REFRESH_SECRET) as { id: string; rol: string };
};
