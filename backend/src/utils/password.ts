import bcrypt from 'bcryptjs';

// Costo fijo de bcrypt: 10 rondas, también en desarrollo. No se baja para
// "ganar velocidad" porque los hashes débiles terminan copiándose a otros
// entornos y 10 rondas ya es un costo aceptable (~100 ms por hash).
const BCRYPT_ROUNDS = 10;

export const hashPassword = async (password: string) => {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string) => {
    return bcrypt.compare(password, hash);
};
