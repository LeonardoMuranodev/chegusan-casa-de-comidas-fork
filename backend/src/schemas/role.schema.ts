import { z } from 'zod';

const roleNameValidation = z
    .string()
    .trim()
    .min(2, 'El nombre del rol debe tener al menos 2 caracteres.')
    .max(50, 'El nombre del rol no puede superar los 50 caracteres.');

export const createRoleSchema = z.object({
    name: roleNameValidation,
});

export const updateRoleSchema = z.object({
    name: roleNameValidation,
});

export const roleParamsSchema = z.object({
    id: z.string().uuid('Debe ser un identificador (UUID) válido.'),
});

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type RoleParamsInput = z.infer<typeof roleParamsSchema>;