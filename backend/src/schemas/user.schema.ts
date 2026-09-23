import { z } from 'zod';
import {
    addressValidation,
    avatarUrlValidation,
    bioValidation,
    birthDateValidation,
    emailValidation,
    lastNameValidation,
    nameValidation,
    passwordValidation,
    phoneValidation,
} from './auth.schema';

const uuidMessage = 'Debe ser un identificador (UUID) válido.';

export const createUserSchema = z.object({
    first_name: nameValidation,
    last_name: lastNameValidation,
    phone: phoneValidation,
    email: emailValidation,
    password: passwordValidation,
    roleId: z.string({ required_error: 'Seleccioná un rol.' }).uuid(uuidMessage),
    branchId: z.string().uuid(uuidMessage).optional().nullable(),
    isActive: z.boolean().optional().default(true),
    address: addressValidation,
    birth_date: birthDateValidation,
    bio: bioValidation,
    avatar_url: avatarUrlValidation,
});

export const updateUserSchema = z.object({
    first_name: nameValidation,
    last_name: lastNameValidation,
    phone: phoneValidation,
    email: emailValidation,
    password: passwordValidation.optional().or(z.literal('')).nullable(),
    roleId: z.string({ required_error: 'Seleccioná un rol.' }).uuid(uuidMessage),
    branchId: z.string().uuid(uuidMessage).optional().nullable(),
    isActive: z.boolean().optional(),
    address: addressValidation,
    birth_date: birthDateValidation,
    bio: bioValidation,
    avatar_url: avatarUrlValidation,
});

export const userParamsSchema = z.object({
    id: z.string().uuid(uuidMessage),
});

export const userQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    roleId: z.string().uuid(uuidMessage).optional(),
    branchId: z.string().uuid(uuidMessage).optional(),
    isActive: z
        .enum(['true', 'false'])
        .optional()
        .transform((v) => (v === undefined ? undefined : v === 'true')),
    search: z.string().trim().max(200).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserParamsInput = z.infer<typeof userParamsSchema>;
export type ListUsersQuery = z.infer<typeof userQuerySchema>;