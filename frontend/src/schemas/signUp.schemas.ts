import { z } from "zod";

const passwordSchema = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(3, { message: "Mínimo 3 letras" })
      .regex(/^[a-zA-Z\s]*$/, { message: "Solo letras permitidas" }),
    lastName: z
      .string()
      .min(3, { message: "Mínimo 3 letras" })
      .regex(/^[a-zA-Z\s]*$/, { message: "Solo letras permitidas" }),
    phone: z
      .string()
      .min(6, { message: "Teléfono no válido" })
      .regex(/^[0-9]+$/, { message: "Solo números" }),
    email: z
      .string()
      .email({ message: "Email inválido, utiliza el formato correcto." }),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Requerido"),
    street: z
      .string({ required_error: "La calle es obligatoria" })
      .trim()
      .min(3, { message: "Mínimo 3 caracteres" })
      .max(150, { message: "Máximo 150 caracteres" }),
    number: z
      .string({ required_error: "El número es obligatorio" })
      .trim()
      .min(1, { message: "Requerido" })
      .max(20, { message: "Máximo 20 caracteres" }),
    city: z
      .string({ required_error: "La ciudad/localidad es obligatoria" })
      .trim()
      .min(2, { message: "Mínimo 2 caracteres" })
      .max(100, { message: "Máximo 100 caracteres" }),
    postalCode: z
      .string({ required_error: "El código postal es obligatorio" })
      .trim()
      .min(3, { message: "Requerido" })
      .max(20, { message: "Máximo 20 caracteres" }),
    apartment: z.string().trim().max(50, "Máximo 50 caracteres").optional(),
    instructions: z.string().trim().max(255, "Máximo 255 caracteres").optional(),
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
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
