import { z } from "zod";

const passwordSchema = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

export const loginSchema = z.object({
  email: z
    .string()
    .email({ message: "Email inválido, utiliza el formato correcto." }),
  password: passwordSchema,
});

export type LoginFormData = z.infer<typeof loginSchema>;
