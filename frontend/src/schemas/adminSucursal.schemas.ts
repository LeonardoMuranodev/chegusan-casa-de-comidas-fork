import { z } from "zod";

export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function timeStringToMinutes(timeStr: string): number {
  const parts = timeStr.trim().split(":");
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  return hours * 60 + minutes;
}

export const scheduleItemSchema = z.object({
  dayOfWeek: z.number().min(0).max(6),
  openingTime: z.string().regex(TIME_REGEX, "Formato HH:mm"),
  closingTime: z.string().regex(TIME_REGEX, "Formato HH:mm"),
});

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
  regionalAdminId: z
    .string()
    .uuid("ID de administrador regional inválido")
    .nullable()
    .optional(),
  schedules: z
    .array(scheduleItemSchema)
    .min(1, "Configurá al menos un día con horario")
    .superRefine((items, ctx) => {
      const byDay = new Map<number, { openingTime: string; closingTime: string }[]>();
      for (const item of items) {
        const openMin = timeStringToMinutes(item.openingTime);
        const closeMin = timeStringToMinutes(item.closingTime);
        if (openMin >= closeMin) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Apertura (${item.openingTime}) debe ser anterior al cierre (${item.closingTime})`,
          });
          return;
        }
        if (!byDay.has(item.dayOfWeek)) byDay.set(item.dayOfWeek, []);
        byDay.get(item.dayOfWeek)!.push(item);
      }
      for (const [, shifts] of byDay.entries()) {
        const sorted = [...shifts].sort(
          (a, b) => timeStringToMinutes(a.openingTime) - timeStringToMinutes(b.openingTime),
        );
        for (let i = 0; i < sorted.length - 1; i++) {
          if (timeStringToMinutes(sorted[i].closingTime) > timeStringToMinutes(sorted[i + 1].openingTime)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `Turnos ${sorted[i].openingTime}-${sorted[i].closingTime} y ${sorted[i + 1].openingTime}-${sorted[i + 1].closingTime} se superponen`,
            });
            return;
          }
        }
      }
    }),
});

export type BranchFormData = z.infer<typeof branchFormSchema>;
