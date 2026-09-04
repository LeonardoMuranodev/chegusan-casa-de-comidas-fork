import { z } from 'zod';

const passwordValidation = z
    .string()
    .min(5, { message: 'La contraseña debe tener al menos 5 caracteres.' })
    .regex(/[a-z]/, { message: 'La contraseña debe contener al menos una letra minúscula.' })
    .regex(/[A-Z]/, { message: 'La contraseña debe contener al menos una letra mayúscula.' })
    .regex(/[0-9]/, { message: 'La contraseña debe contener al menos un número.' });

export const loginSchema = z.object({
    email: z.string().email('Debe ser un correo electrónico válido, por ejemplo: usuario@correo.com.'),
    password: z.string().min(1, 'La contraseña es obligatoria para iniciar sesión.'),
});

export const registerSchema = z.object({
    first_name: z.string()
        .min(3, 'El nombre debe tener al menos 3 caracteres.')
        .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo puede contener letras y espacios.'),
    last_name: z.string()
        .min(3, 'El apellido debe tener al menos 3 caracteres.')
        .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El apellido solo puede contener letras y espacios.'),
    phone: z.string()
        .min(6, 'El teléfono debe tener al menos 6 dígitos.')
        .regex(/^[0-9]+$/, 'El teléfono solo puede contener números enteros.'),
    email: z.string().email('Debe ser un correo electrónico válido, por ejemplo: usuario@correo.com.'),
    password: passwordValidation,
});
