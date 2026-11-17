import { z } from "zod";

const passwordValidation = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

const commonUserSchema = {
  first_name: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(3, { message: "El nombre debe tener al menos 3 letras" })
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]+$/, {
      message: "Solo letras y espacios permitidos",
    }),
  last_name: z
    .string({ required_error: "El apellido es obligatorio" })
    .trim()
    .min(2, { message: "El apellido debe tener al menos 2 letras" })
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]+$/, {
      message: "Solo letras y espacios permitidos",
    }),
  phone: z
    .string({ required_error: "El teléfono es obligatorio" })
    .trim()
    .min(6, { message: "El teléfono debe tener al menos 6 números" })
    .regex(/^[0-9]+$/, { message: "Solo números permitidos" }),
  email: z
    .string({ required_error: "El email es obligatorio" })
    .trim()
    .email({ message: "Email inválido, por ejemplo usuario@correo.com" }),
  roleId: z
    .string({ required_error: "Seleccioná un rol" })
    .uuid({ message: "Seleccioná un rol válido" }),
  branchId: z
    .string()
    .uuid("Seleccioná una sucursal válida")
    .optional()
    .nullable()
    .or(z.literal("")),
  isActive: z.boolean(),
  street: z
    .string()
    .trim()
    .min(3, "Mínimo 3 caracteres")
    .max(150, "Máximo 150 caracteres"),
  number: z
    .string()
    .trim()
    .min(1, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  city: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(100, "Máximo 100 caracteres"),
  postalCode: z
    .string()
    .trim()
    .min(3, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  apartment: z.string().trim().optional(),
  instructions: z.string().trim().optional(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  birth_date: z
    .string({ required_error: "La fecha de nacimiento es obligatoria" })
    .min(1, { message: "La fecha de nacimiento es obligatoria" })
    .refine(
      (val) => {
        if (!val) return false;
        const date = new Date(val);
        return !isNaN(date.getTime()) && date < new Date();
      },
      { message: "Ingresa una fecha de nacimiento válida" },
    )
    .refine(
      (val) => {
        if (!val) return false;
        const d = new Date(val);
        const today = new Date();
        let age = today.getFullYear() - d.getFullYear();
        const m = today.getMonth() - d.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < d.getDate())) {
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
    .optional()
    .or(z.literal(""))
    .nullable(),
};

export const createSchema = z.object({
  ...commonUserSchema,
  password: passwordValidation,
});

export const editSchema = z.object({
  ...commonUserSchema,
  password: z
    .string()
    .optional()
    .refine(
      (val) =>
        !val ||
        (val.length >= 5 &&
          /[a-z]/.test(val) &&
          /[A-Z]/.test(val) &&
          /[0-9]/.test(val)),
      { message: "Mínimo 5 caracteres, 1 mayúscula, 1 minúscula y 1 número" },
    ),
});

export type CreateFormData = z.infer<typeof createSchema>;
export type EditFormData = z.infer<typeof editSchema>;
