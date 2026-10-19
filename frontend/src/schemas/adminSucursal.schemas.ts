import { z } from "zod";

export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const branchFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(120, "Máximo 120 caracteres"),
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
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{6,30}$/, "Teléfono 6-30 (números, +, -, espacio)"),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  imageUrl: z.string().trim().url("URL inválida").max(500, "Máximo 500"),
  isActive: z.boolean(),
  schedules: z
    .array(
      z.object({
        dayOfWeek: z.number().min(0).max(6),
        openingTime: z.string().regex(TIME_REGEX, "Formato HH:mm"),
        closingTime: z.string().regex(TIME_REGEX, "Formato HH:mm"),
      }),
    )
    .min(1, "Seleccioná al menos un día con horario"),
});

export type BranchFormData = z.infer<typeof branchFormSchema>;
