import { z } from 'zod';

export const passwordValidation = z
    .string()
    .min(5, { message: 'La contraseña debe tener al menos 5 caracteres.' })
    .regex(/[a-z]/, { message: 'La contraseña debe contener al menos una letra minúscula.' })
    .regex(/[A-Z]/, { message: 'La contraseña debe contener al menos una letra mayúscula.' })
    .regex(/[0-9]/, { message: 'La contraseña debe contener al menos un número.' });

export const nameValidation = z.string()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo puede contener letras y espacios.');

export const phoneValidation = z.string()
    .min(6, 'El teléfono debe tener al menos 6 dígitos.')
    .regex(/^[0-9]+$/, 'El teléfono solo puede contener números enteros.');

export const emailValidation = z.string().email('Debe ser un correo electrónico válido, por ejemplo: usuario@correo.com.');

export const loginSchema = z.object({
    email: emailValidation,
    password: z.string().min(1, 'La contraseña es obligatoria para iniciar sesión.'),
});

export const registerSchema = z.object({
    first_name: nameValidation,
    last_name: nameValidation,
    phone: phoneValidation,
    email: emailValidation,
    password: passwordValidation,
    address: z.string().trim().max(255).optional().nullable(),
    birth_date: z.string().or(z.date()).optional().nullable(),
});

export const updateProfileSchema = z.object({
    first_name: nameValidation.optional(),
    last_name: z.string().regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/, 'Solo letras y espacios.').optional().nullable(),
    phone: z.string().regex(/^[0-9]*$/, 'Solo números.').optional().nullable(),
    address: z.string().trim().max(255).optional().nullable(),
    birth_date: z.string().or(z.date()).optional().nullable().transform(val => val === '' ? null : val),
    bio: z.string().trim().optional().nullable(),
    avatar_url: z.string().url().max(500).optional().or(z.literal('')).nullable(),
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'La contraseña actual es requerida.'),
    newPassword: passwordValidation,
});