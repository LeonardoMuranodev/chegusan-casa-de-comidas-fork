import { Op, type Transaction } from 'sequelize';
import { Branch, Role, User, sequelize } from '../models';
import { CreateUserInput, ListUsersQuery, UpdateUserInput } from '../schemas/user.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { hashPassword } from '../utils/password';
import { deleteImageByUrl } from './imageStorage.service';

const REGIONAL_ROLE_NAME = 'administrador regional';

const resolveBranchId = async (
  branchId?: string | null,
  transaction?: Transaction,
): Promise<string> => {
  if (branchId) {
    const branch = await Branch.findByPk(branchId, {
      attributes: ['id', 'isActive'],
      transaction,
    });
    if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'La sucursal especificada no existe.', 400);
    if (!branch.isActive) throw new ApiError('BRANCH_INACTIVE', 'La sucursal especificada no está activa.', 400);
    return branchId;
  }
  const fallback = await Branch.findOne({
    where: { isActive: true },
    order: [['createdAt', 'ASC']],
    attributes: ['id'],
    transaction,
  });
  if (!fallback) throw new ApiError('NO_ACTIVE_BRANCH', 'No hay sucursales activas disponibles.', 400);
  return fallback.id;
};

const branchAlreadyHasRegionalAdmin = () =>
  new ApiError(
    'BRANCH_ALREADY_HAS_REGIONAL_ADMIN',
    'Esta sucursal ya tiene un administrador regional asignado.',
    409,
  );

const USER_ATTRIBUTES = [
    'id',
    'first_name',
    'last_name',
    'phone',
    'email',
    'roleId',
    'branchId',
    'isActive',
    'birth_date',
    'bio',
    'avatar_url',
    'createdAt',
    'updatedAt',
];

const ROLE_INCLUDE = { model: Role, as: 'role', attributes: ['id', 'name'] };
const BRANCH_INCLUDE = { model: Branch, as: 'branch', attributes: ['id', 'name'] };

const assertRoleExists = async (roleId: string): Promise<Role> => {
    const role = await Role.findByPk(roleId, { attributes: ['id', 'name'] });
    if (!role) {
        throw new ApiError('ROLE_NOT_FOUND', 'El rol especificado no existe.', 400);
    }
    return role;
};

const assertEmailAvailable = async (email: string, excludeId?: string): Promise<void> => {
    const where: Record<string, unknown> = { email };
    if (excludeId) where.id = { [Op.ne]: excludeId };
    const existing = await User.findOne({ where, attributes: ['id'], paranoid: false });
    if (existing) {
        throw new ApiError('EMAIL_ALREADY_EXISTS', 'Este correo ya está registrado.', 409);
    }
};

const getRoleId = async (userId: string): Promise<string | null> => {
    const user = await User.findByPk(userId, { attributes: ['roleId'] });
    return user ? user.roleId : null;
};

const isAdmin = async (userId: string): Promise<boolean> => {
    const user = await User.findByPk(userId, { attributes: ['roleId'], include: [ROLE_INCLUDE] });
    return user?.role?.name === 'administrador';
};

const assertNotLastAdmin = async (excludeUserId: string): Promise<void> => {
    const adminRole = await Role.findOne({ where: { name: 'administrador' }, attributes: ['id'] });
    if (!adminRole) return;
    const remainingAdmins = await User.count({
        where: { roleId: adminRole.id, id: { [Op.ne]: excludeUserId } },
    });
    if (remainingAdmins === 0) {
        throw new ApiError('LAST_ADMIN', 'No se puede quitar ni eliminar al último administrador.', 400);
    }
};

export const listUsers = async (query: ListUsersQuery) => {
    const { page = 1, limit = 20, roleId, branchId, isActive, search } = query;

    const where: Record<string | symbol, unknown> = {};
    if (roleId) where.roleId = roleId;
    if (branchId) where.branchId = branchId;
    if (typeof isActive === 'boolean') where.isActive = isActive;
    if (search) {
        where[Op.or] = [
            { first_name: { [Op.iLike]: `%${search}%` } },
            { last_name: { [Op.iLike]: `%${search}%` } },
            { email: { [Op.iLike]: `%${search}%` } },
        ];
    }

    const { rows, count } = await User.findAndCountAll({
        where,
        attributes: USER_ATTRIBUTES,
        include: [ROLE_INCLUDE, BRANCH_INCLUDE],
        order: [['createdAt', 'DESC']],
        limit,
        offset: (page - 1) * limit,
    });

    return buildPaginatedResponse(rows, page, limit, count);
};

export const getUserById = async (id: string) => {
    const user = await User.findByPk(id, { attributes: USER_ATTRIBUTES, include: [ROLE_INCLUDE, BRANCH_INCLUDE] });
    if (!user) {
        throw new ApiError('USER_NOT_FOUND', 'Usuario no encontrado.');
    }

    const { Address } = await import('../models/Address');
    const mainAddress = await Address.findOne({ where: { userId: id, isMain: true } });

    const userData = user.toJSON();
    if (mainAddress) {
        userData.street = mainAddress.street;
        userData.number = mainAddress.number;
        userData.city = mainAddress.city;
        userData.postalCode = mainAddress.postalCode;
        userData.apartment = mainAddress.apartment;
        userData.instructions = mainAddress.instructions;
        userData.latitude = mainAddress.latitude;
        userData.longitude = mainAddress.longitude;
    }

    return userData;
};

export const createUser = async (input: CreateUserInput) => {
    const role = await assertRoleExists(input.roleId);
    const isRegionalAdmin = role.name === REGIONAL_ROLE_NAME;
    if (isRegionalAdmin && !input.branchId) {
        throw new ApiError('BRANCH_REQUIRED', 'Debes especificar una sucursal para el Administrador Regional.', 400);
    }
    await assertEmailAvailable(input.email);

    const password = await hashPassword(input.password);
    // Los datos de dirección no son columnas de usuarios: viven en addresses.
    const {
        street,
        number,
        city,
        postalCode,
        apartment,
        instructions,
        latitude,
        longitude,
        ...userProfile
    } = input;

    const user = await sequelize.transaction(async (transaction) => {
        const branchId = await resolveBranchId(input.branchId ?? null, transaction);
        if (isRegionalAdmin) {
            const branch = await Branch.findByPk(branchId, {
                attributes: ['id', 'regionalAdminId'],
                transaction,
            });
            if (branch?.regionalAdminId) throw branchAlreadyHasRegionalAdmin();
        }

        const created = await User.create({ ...userProfile, branchId, password }, { transaction });

        if (isRegionalAdmin) {
            const [updated] = await Branch.update(
                { regionalAdminId: created.id },
                {
                    where: { id: branchId, regionalAdminId: null },
                    transaction,
                },
            );
            if (updated === 0) throw branchAlreadyHasRegionalAdmin();
        }

        if (street && number && city && postalCode) {
            const { Address } = await import('../models/Address');
            await Address.create({
                userId: created.id,
                street,
                number,
                city,
                postalCode,
                apartment: apartment || null,
                instructions: instructions || null,
                latitude: latitude ?? null,
                longitude: longitude ?? null,
                isMain: true,
            }, { transaction });
        }

        return created;
    });

    return getUserById(user.id);
};

export const updateUser = async (id: string, input: UpdateUserInput) => {
    const user = await findOrThrow(User, id, 'USER_NOT_FOUND', 'Usuario no encontrado.');
    const previousAvatarUrl = user.avatar_url;

    if (input.email && input.email !== user.email) {
        await assertEmailAvailable(input.email, id);
    }

    if (input.roleId) {
        const role = await assertRoleExists(input.roleId);
        if ((await getRoleId(id)) !== input.roleId && (await isAdmin(id))) {
            await assertNotLastAdmin(id);
        }
        if (role.name === REGIONAL_ROLE_NAME && !input.branchId && !user.branchId) {
            throw new ApiError('BRANCH_REQUIRED', 'Debes especificar una sucursal para el Administrador Regional.', 400);
        }
    }

    const data: Record<string, unknown> = { ...input };
    if (input.branchId !== undefined) {
        data.branchId = await resolveBranchId(input.branchId);
    }
    if (data.password && typeof data.password === 'string' && data.password.trim() !== '') {
        data.password = await hashPassword(data.password as string);
    } else {
        delete data.password;
    }
    delete data.street;
    delete data.number;
    delete data.city;
    delete data.postalCode;
    delete data.apartment;
    delete data.instructions;
    delete data.latitude;
    delete data.longitude;

    await user.update(data);

    if (input.avatar_url !== undefined && input.avatar_url !== previousAvatarUrl) {
        await deleteImageByUrl(previousAvatarUrl);
    }

    if (input.street && input.number && input.city && input.postalCode) {
        const { Address } = await import('../models/Address');
        const mainAddress = await Address.findOne({ where: { userId: id, isMain: true } });
        if (mainAddress) {
            await mainAddress.update({
                street: input.street,
                number: input.number,
                city: input.city,
                postalCode: input.postalCode,
                apartment: input.apartment || null,
                instructions: input.instructions || null,
                latitude: input.latitude ?? null,
                longitude: input.longitude ?? null,
            });
        } else {
            await Address.create({
                userId: id,
                street: input.street,
                number: input.number,
                city: input.city,
                postalCode: input.postalCode,
                apartment: input.apartment || null,
                instructions: input.instructions || null,
                latitude: input.latitude ?? null,
                longitude: input.longitude ?? null,
                isMain: true,
            });
        }
    }

    return getUserById(id);
};

export const removeUser = async (id: string, actorId: string): Promise<void> => {
    if (id === actorId) {
        throw new ApiError('CANNOT_DELETE_SELF', 'No podés eliminarte a vos mismo.', 400);
    }

    const user = await findOrThrow(User, id, 'USER_NOT_FOUND', 'Usuario no encontrado.');

    if (await isAdmin(id)) {
        await assertNotLastAdmin(id);
    }

    await user.destroy();
};

export const setUserActive = async (id: string, isActive: boolean, actorId: string) => {
    const user = await findOrThrow(User, id, 'USER_NOT_FOUND', 'Usuario no encontrado.');

    if (!isActive) {
        if (id === actorId) {
            throw new ApiError('CANNOT_DEACTIVATE_SELF', 'No podés desactivarte a vos mismo.', 400);
        }
        if (await isAdmin(id)) {
            await assertNotLastAdmin(id);
        }
    }

    await user.update({ isActive });
    return getUserById(id);
};

export const restoreUser = async (id: string) => {
    const user = await User.findOne({ where: { id }, paranoid: false });
    if (!user) {
        throw new ApiError('USER_NOT_FOUND', 'Usuario no encontrado.', 404);
    }
    await user.restore();
    return getUserById(id);
};