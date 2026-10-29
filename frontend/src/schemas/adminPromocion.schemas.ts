import { z } from "zod";
import { PROMOTION_TYPES } from "../types/promotion";

export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const promotionFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: "Mínimo 2 caracteres" })
      .max(150, { message: "Máximo 150 caracteres" }),
    type: z.enum(PROMOTION_TYPES, {
      errorMap: () => ({ message: "Seleccioná un tipo" }),
    }),
    description: z
      .string()
      .max(2000, { message: "Máximo 2000 caracteres" })
      .optional()
      .transform((v) => (v?.trim() ? v : null)),
    validDays: z
      .array(z.number())
      .min(1, { message: "Seleccioná al menos un día" }),
    startTime: z.string().regex(TIME_REGEX, { message: "Formato HH:mm" }),
    endTime: z.string().regex(TIME_REGEX, { message: "Formato HH:mm" }),
    imageUrl: z.preprocess(
      (v) => (typeof v === "string" && !v.trim() ? null : v),
      z
        .string()
        .trim()
        .url("URL inválida")
        .max(500, "Máximo 500 caracteres")
        .nullable()
        .optional(),
    ),
    isActive: z.boolean(),
    branchId: z.preprocess(
      (v) => (v === "" ? null : v),
      z.string().uuid({ message: "Sucursal inválida" }).nullable().optional(),
    ),
    productIds: z
      .array(z.string().uuid())
      .min(1, { message: "Seleccioná al menos un producto" }),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: "El horario de fin debe ser posterior al de inicio",
    path: ["endTime"],
  });

export type PromotionFormData = z.infer<typeof promotionFormSchema>;
