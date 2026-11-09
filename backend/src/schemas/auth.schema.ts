import { z } from 'zod';

export const passwordValidation = z
    .string({ required_error: 'La contraseña es obligatoria.' })
    .min(5, { message: 'La contraseña debe tener al menos 5 caracteres.' })
    .regex(/[a-z]/, { message: 'La contraseña debe contener al menos una letra minúscula.' })
    .regex(/[A-Z]/, { message: 'La contraseña debe contener al menos una letra mayúscula.' })
    .regex(/[0-9]/, { message: 'La contraseña debe contener al menos un número.' });

export const nameValidation = z
    .string({ required_error: 'El nombre es obligatorio.' })
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo puede contener letras y espacios.');

export const lastNameValidation = z
    .string({ required_error: 'El apellido es obligatorio.' })
    .trim()
    .min(2, 'El apellido debe tener al menos 2 caracteres.')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El apellido solo puede contener letras y espacios.');

export const phoneValidation = z
    .string({ required_error: 'El teléfono es obligatorio.' })
    .trim()
    .min(6, 'El teléfono debe tener al menos 6 dígitos.')
    .regex(/^[0-9]+$/, 'El teléfono solo puede contener números enteros.');

export const emailValidation = z
    .string({ required_error: 'El correo electrónico es obligatorio.' })
    .trim()
    .email('Debe ser un correo electrónico válido, por ejemplo: usuario@correo.com.');

export const streetValidation = z
    .string({ required_error: 'La calle es obligatoria.' })
    .trim()
    .min(3, 'La calle debe tener al menos 3 caracteres.')
    .max(150, 'La calle no puede superar los 150 caracteres.');

export const numberValidation = z
    .string({ required_error: 'El número es obligatorio.' })
    .trim()
    .min(1, 'El número debe tener al menos 1 carácter.')
    .max(20, 'El número no puede superar los 20 caracteres.');

export const cityValidation = z
    .string({ required_error: 'La localidad es obligatoria.' })
    .trim()
    .min(2, 'La localidad debe tener al menos 2 caracteres.')
    .max(100, 'La localidad no puede superar los 100 caracteres.');

export const postalCodeValidation = z
    .string({ required_error: 'El código postal es obligatorio.' })
    .trim()
    .min(3, 'El código postal debe tener al menos 3 caracteres.')
    .max(20, 'El código postal no puede superar los 20 caracteres.');

export const birthDateValidation = z
    .string({ required_error: 'La fecha de nacimiento es obligatoria.' })
    .min(1, 'La fecha de nacimiento es obligatoria.')
    .refine((val) => {
        if (!val) return false;
        const d = new Date(val);
        return !isNaN(d.getTime());
    }, { message: 'Debe ser una fecha de nacimiento válida.' })
    .refine((val) => {
        if (!val) return false;
        const d = new Date(val);
        const today = new Date();
        let age = today.getFullYear() - d.getFullYear();
        const m = today.getMonth() - d.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < d.getDate())) {
            age--;
        }
        return age >= 18;
    }, { message: 'Debes ser mayor de 18 años.' });

export const bioValidation = z.string().trim().optional().nullable();

export const avatarUrlValidation = z
    .string()
    .trim()
    .url('Debe ser una URL válida.')
    .max(500)
    .optional()
    .or(z.literal(''))
    .nullable();

export const loginSchema = z.object({
    email: emailValidation,
    password: z.string().min(1, 'La contraseña es obligatoria para iniciar sesión.'),
});

export const registerSchema = z.object({
    first_name: nameValidation,
    last_name: lastNameValidation,
    phone: phoneValidation,
    email: emailValidation,
    password: passwordValidation,
    street: streetValidation,
    number: numberValidation,
    city: cityValidation,
    postalCode: postalCodeValidation,
    apartment: z.string().trim().max(50).optional(),
    instructions: z.string().trim().max(255).optional(),
    latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
    longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
    birth_date: birthDateValidation,
});

export const updateProfileSchema = z.object({
    first_name: nameValidation,
    last_name: lastNameValidation,
    phone: phoneValidation,
    birth_date: birthDateValidation,
    bio: bioValidation,
    avatar_url: avatarUrlValidation,
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'La contraseña actual es requerida.'),
    newPassword: passwordValidation,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;