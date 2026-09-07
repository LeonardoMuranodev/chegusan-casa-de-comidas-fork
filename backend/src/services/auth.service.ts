import { User } from '../models/User';
import bcrypt from 'bcrypt';

export const findUserByEmail = async (email: string) => {
    return await User.findOne({ where: { email } });
};

export const findUserByIdWithoutPassword = async (id: string) => {
    return await User.findByPk(id, { attributes: { exclude: ['password'] } });
};

export const validateCredentials = async (password: string, hash: string) => {
    return await bcrypt.compare(password, hash);
};

export const createUser = async (userData: any) => {
    //Saltos de 10 en prod para cumplir con el RNF
    const rounds = process.env.NODE_ENV === 'development' ? 3 : 10;
    const hashedPassword = await bcrypt.hash(userData.password, rounds);

    return await User.create({
        ...userData,
        password: hashedPassword,
        rol: 'usuario'
    });
};
