import { z } from "zod";

export const addressSchema = z.object({
  street: z
    .string({ required_error: "La calle es obligatoria" })
    .trim()
    .min(3, "Mínimo 3 caracteres")
    .max(150, "Máximo 150 caracteres"),
  number: z
    .string({ required_error: "El número es obligatorio" })
    .trim()
    .min(1, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  city: z
    .string({ required_error: "La localidad es obligatoria" })
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(100, "Máximo 100 caracteres"),
  postalCode: z
    .string({ required_error: "El código postal es obligatorio" })
    .trim()
    .min(3, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  apartment: z.string().trim().max(50, "Máximo 50 caracteres").optional(),
  instructions: z.string().trim().max(255, "Máximo 255 caracteres").optional(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
});

export type AddressFormData = z.infer<typeof addressSchema>;
