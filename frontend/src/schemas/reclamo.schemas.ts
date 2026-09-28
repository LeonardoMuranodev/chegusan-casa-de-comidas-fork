import { z } from "zod";

export const claimSchema = z.object({
  type: z
    .string()
    .min(1, { message: "Por favor selecciona el motivo de tu reclamo." }),
  orderNumber: z.string().optional(),
  subject: z
    .string()
    .trim()
    .min(3, { message: "El asunto debe tener al menos 3 caracteres." })
    .max(150, { message: "Máximo 150 caracteres." }),
  description: z
    .string()
    .trim()
    .min(10, {
      message: "Por favor detalla tu reclamo con al menos 10 caracteres.",
    })
    .max(3000, { message: "Máximo 3000 caracteres." }),
  guestName: z.string().optional(),
  guestEmail: z.string().optional(),
  guestPhone: z.string().optional(),
});

export type ClaimFormData = z.infer<typeof claimSchema>;
