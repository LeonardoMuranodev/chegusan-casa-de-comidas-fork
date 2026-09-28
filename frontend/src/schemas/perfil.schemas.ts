import { z } from "zod";

export const NAME_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

export const updateProfileSchema = z.object({
  first_name: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(3, "El nombre debe tener al menos 3 letras")
    .regex(NAME_REGEX, "Solo letras y espacios permitidos"),
  last_name: z
    .string({ required_error: "El apellido es obligatorio" })
    .trim()
    .min(2, "El apellido debe tener al menos 2 letras")
    .regex(NAME_REGEX, "Solo letras y espacios permitidos"),
  phone: z
    .string({ required_error: "El teléfono es obligatorio" })
    .trim()
    .min(6, "El teléfono debe tener al menos 6 números")
    .regex(/^[0-9]+$/, "Solo números permitidos"),
  birth_date: z
    .string({ required_error: "La fecha de nacimiento es obligatoria" })
    .min(1, "La fecha de nacimiento es obligatoria")
    .refine(
      (val) => {
        if (!val) return false;
        const date = new Date(val);
        if (isNaN(date.getTime()) || date >= new Date()) return false;
        const today = new Date();
        let age = today.getFullYear() - date.getFullYear();
        const month = today.getMonth() - date.getMonth();
        if (month < 0 || (month === 0 && today.getDate() < date.getDate())) {
          age--;
        }
        return age >= 18;
      },
      { message: "Debes ser mayor de 18 años" },
    ),
  bio: z.string().trim().optional().nullable(),
  avatar_url: z
    .string()
    .trim()
    .url("Debe ser una URL válida (ej. https://ejemplo.com/foto.jpg)")
    .max(500, "Máximo 500 caracteres")
    .optional()
    .or(z.literal(""))
    .nullable(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "La contraseña actual es requerida"),
    newPassword: z
      .string()
      .min(5, "Mínimo 5 caracteres")
      .regex(/[a-z]/, "Debe contener al menos una minúscula")
      .regex(/[A-Z]/, "Debe contener al menos una mayúscula")
      .regex(/[0-9]/, "Debe contener un número"),
    confirmPassword: z.string().min(1, "Confirma la nueva contraseña"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export type ProfileFormData = z.infer<typeof updateProfileSchema>;
export type PasswordFormData = z.infer<typeof changePasswordSchema>;
