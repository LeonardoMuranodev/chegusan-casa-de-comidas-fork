import { z } from 'zod';
import { emailValidation, nameValidation, passwordValidation, phoneValidation } from './auth.schema';

const uuidMessage = 'Debe ser un identificador (UUID) válido.';

export const createUserSchema = z.object({
    first_name: nameValidation,
    last_name: z.string().regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/, 'Solo letras y espacios.').optional().nullable(),
    phone: z.string().regex(/^[0-9]*$/, 'Solo números.').optional().nullable(),
    email: emailValidation,
    password: passwordValidation,
    roleId: z.string().uuid(uuidMessage),
    branchId: z.string().uuid(uuidMessage).optional().nullable(),
    isActive: z.boolean().optional().default(true),
    address: z.string().trim().max(255).optional().nullable(),
    birth_date: z.string().or(z.date()).optional().nullable().transform(val => val === '' ? null : val),
    bio: z.string().trim().optional().nullable(),
    avatar_url: z.string().url('Debe ser una URL válida.').max(500).optional().or(z.literal('')).nullable(),
});

export const updateUserSchema = z.object({
    first_name: nameValidation.optional(),
    last_name: z.string().regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/, 'Solo letras y espacios.').optional().nullable(),
    phone: z.string().regex(/^[0-9]*$/, 'Solo números.').optional().nullable(),
    email: emailValidation.optional(),
    password: passwordValidation.optional(),
    roleId: z.string().uuid(uuidMessage).optional(),
    branchId: z.string().uuid(uuidMessage).optional().nullable(),
    isActive: z.boolean().optional(),
    address: z.string().trim().max(255).optional().nullable(),
    birth_date: z.string().or(z.date()).optional().nullable().transform(val => val === '' ? null : val),
    bio: z.string().trim().optional().nullable(),
    avatar_url: z.string().url('Debe ser una URL válida.').max(500).optional().or(z.literal('')).nullable(),
});

export const userParamsSchema = z.object({
    id: z.string().uuid(uuidMessage),
});

export const userQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    roleId: z.string().uuid(uuidMessage).optional(),
    branchId: z.string().uuid(uuidMessage).optional(),
    isActive: z.coerce.boolean().optional(),
    search: z.string().trim().max(200).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserParamsInput = z.infer<typeof userParamsSchema>;
export type ListUsersQuery = z.infer<typeof userQuerySchema>;