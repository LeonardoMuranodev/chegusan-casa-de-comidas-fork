import { User } from '../models/User';
import { hashPassword, comparePassword } from '../utils/password';

export const findUserByEmail = async (email: string) => {
    return await User.findOne({ where: { email } });
};

export const findUserByIdWithoutPassword = async (id: string) => {
    return await User.findByPk(id, { attributes: { exclude: ['password'] } });
};

export const validateCredentials = async (password: string, hash: string) => {
    return await comparePassword(password, hash);
};

export const createUser = async (userData: any) => {
    const hashedPassword = await hashPassword(userData.password);

    return await User.create({
        ...userData,
        password: hashedPassword,
        rol: 'usuario'
    });
};
