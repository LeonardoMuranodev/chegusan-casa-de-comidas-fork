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

    const user = await User.create({
        ...userData,
        branchId,
        password: hashedPassword,
        roleId: usuarioRole ? usuarioRole.id : null,
    });

    if (userData.street && userData.number && userData.city && userData.postalCode) {
        const { Address } = await import('../models/Address');
        await Address.create({
            userId: user.id,
            street: userData.street,
            number: userData.number,
            city: userData.city,
            postalCode: userData.postalCode,
            apartment: userData.apartment || null,
            instructions: userData.instructions || null,
            isMain: true,
        });
    }

    return user;
};

export const updateProfile = async (userId: string, data: any) => {
    const user = await User.findByPk(userId);
    if (!user) throw new ApiError('USER_NOT_FOUND', 'Usuario no encontrado.', 404);

    const updateData = { ...data };
    delete updateData.roleId;
    delete updateData.branchId;
    delete updateData.password;

    await user.update(updateData);
    return findUserByIdWithoutPassword(userId);
};

export const changePassword = async (userId: string, currentPass: string, newPass: string) => {
    const user = await User.findByPk(userId);
    if (!user) throw new ApiError('USER_NOT_FOUND', 'Usuario no encontrado.', 404);

    const isValid = await comparePassword(currentPass, user.password);
    if (!isValid) throw new ApiError('INVALID_CREDENTIALS', 'La contraseña actual es incorrecta.', 400);

    const hashedNewPassword = await hashPassword(newPass);
    await user.update({ password: hashedNewPassword });
};

export const deleteOwnAccount = async (userId: string) => {
    const user = await User.findByPk(userId);
    if (!user) throw new ApiError('USER_NOT_FOUND', 'Usuario no encontrado.', 404);

    const { Order } = await import('../models');
    const orderCount = await Order.count({ where: { userId } });
    if (orderCount > 0) {
        throw new ApiError('USER_HAS_ORDERS', 'No puedes eliminar tu cuenta porque tienes pedidos asociados.', 409);
    }

    await user.destroy();
};

export const setResetToken = async (email: string, token: string, expiry: Date) => {
    const user = await User.findOne({ where: { email } });
    if (!user) return null;

    await user.update({
        reset_token: token,
        reset_token_expiry: expiry,
    });
    return user;
};

export const resetPasswordWithToken = async (token: string, newPass: string) => {
    const { Op } = require('sequelize');
    const user = await User.findOne({
        where: {
            reset_token: token,
            reset_token_expiry: {
                [Op.gt]: new Date(),
            },
        },
    });

    if (!user) throw new ApiError('INVALID_TOKEN', 'El token es inválido o ha expirado.', 400);

    const hashedNewPassword = await hashPassword(newPass);
    await user.update({
        password: hashedNewPassword,
        reset_token: null,
        reset_token_expiry: null,
    });
};