import { Branch } from '../models/Branch';
import { User } from '../models/User';
import { Role } from '../models/Role';
import { hashPassword, comparePassword } from '../utils/password';
import { ApiError } from '../utils/ApiError';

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

    let branchId = userData.branchId ?? null;
    if (!branchId) {
        const fallback = await Branch.findOne({ where: { isActive: true }, order: [['createdAt', 'ASC']], attributes: ['id'] });
        if (!fallback) throw new ApiError('NO_ACTIVE_BRANCH', 'No hay sucursales activas disponibles.', 400);
        branchId = fallback.id;
    } else {
        const branch = await Branch.findByPk(branchId, { attributes: ['id', 'isActive'] });
        if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'La sucursal especificada no existe.', 400);
        if (!branch.isActive) throw new ApiError('BRANCH_INACTIVE', 'La sucursal especificada no está activa.', 400);
    }

    return await User.create({
        ...userData,
        branchId,
        password: hashedPassword,
        roleId: usuarioRole ? usuarioRole.id : null,
    });
};