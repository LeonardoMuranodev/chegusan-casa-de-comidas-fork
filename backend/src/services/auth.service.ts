import { User } from '../models/User';
import { Role } from '../models/Role';
import { hashPassword, comparePassword } from '../utils/password';

const includeRole = { model: Role, as: 'role' };

export const findUserByEmail = async (email: string) => {
    return await User.findOne({ where: { email }, include: [includeRole] });
};

export const findUserByIdWithoutPassword = async (id: string) => {
    return await User.findByPk(id, {
        attributes: { exclude: ['password'] },
        include: [includeRole],
    });
};

export const validateCredentials = async (password: string, hash: string) => {
    return await comparePassword(password, hash);
};

export const createUser = async (userData: any) => {
    const hashedPassword = await hashPassword(userData.password);
    const usuarioRole = await Role.findOne({ where: { name: 'usuario' } });

    return await User.create({
        ...userData,
        password: hashedPassword,
        roleId: usuarioRole ? usuarioRole.id : null,
    });
};