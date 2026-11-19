import { Role } from '../models';

export const SYSTEM_ROLES = ['usuario', 'administrador', 'administrador regional'];

/**
 * Los roles son fijos: se crean en la migración de roles base y no se
 * administran desde la API. Solo se listan para poblar los formularios de
 * usuarios y los filtros del panel.
 */
export const listRoles = async () => {
    return await Role.findAll({ order: [['name', 'ASC']] });
};
