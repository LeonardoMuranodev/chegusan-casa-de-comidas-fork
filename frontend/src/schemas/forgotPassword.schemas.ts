import { z } from "zod";

export const forgotSchema = z.object({
  email: z
    .string()
    .email({ message: "Email inválido, utiliza el formato correcto." }),
});

export type ForgotFormData = z.infer<typeof forgotSchema>;
