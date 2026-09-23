import { Role, User } from '../models';
import { CreateRoleInput, UpdateRoleInput } from '../schemas/role.schema';
import { ApiError } from '../utils/ApiError';
import { findOrThrow } from '../utils/findOrThrow';

const SYSTEM_ROLES = ['usuario', 'administrador'];

export const listRoles = async () => {
    return await Role.findAll({ order: [['name', 'ASC']] });
};

export const createRole = async (input: CreateRoleInput) => {
    const existing = await Role.findOne({ where: { name: input.name } });
    if (existing) {
        throw new ApiError('ROLE_ALREADY_EXISTS', 'Ya existe un rol con ese nombre.', 409);
    }
    return await Role.create(input);
};

export const updateRole = async (id: string, input: UpdateRoleInput) => {
    const role = await findOrThrow(Role, id, 'ROLE_NOT_FOUND', 'Rol no encontrado.');

    if (input.name && input.name !== role.name) {
        const existing = await Role.findOne({ where: { name: input.name } });
        if (existing) {
            throw new ApiError('ROLE_ALREADY_EXISTS', 'Ya existe un rol con ese nombre.', 409);
        }
    }

    await role.update(input);
    return role.reload();
};

export const removeRole = async (id: string): Promise<void> => {
    const role = await findOrThrow(Role, id, 'ROLE_NOT_FOUND', 'Rol no encontrado.');

    if (SYSTEM_ROLES.includes(role.name)) {
        throw new ApiError('SYSTEM_ROLE', `El rol "${role.name}" es del sistema y no puede eliminarse.`, 400);
    }

    const usersAssigned = await User.count({ where: { roleId: role.id } });
    if (usersAssigned > 0) {
        throw new ApiError('ROLE_IN_USE', 'No se puede eliminar un rol asignado a usuarios.', 409);
    }

    await role.destroy();
};