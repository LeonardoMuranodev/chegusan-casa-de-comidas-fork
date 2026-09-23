import bcrypt from 'bcryptjs';

export const hashPassword = async (password: string) => {
    // Saltos de 10 en prod para cumplir con el RNF
    const rounds = process.env.NODE_ENV === 'development' ? 3 : 10;
    return bcrypt.hash(password, rounds);
};

export const comparePassword = async (password: string, hash: string) => {
    return bcrypt.compare(password, hash);
};