import { z } from 'zod';

export const geocodeSearchQuerySchema = z.object({
  q: z.string().trim().min(3, 'Ingresá al menos 3 caracteres.').max(255),
  limit: z.coerce.number().int().min(1).max(10).default(5),
});

export const geocodeReverseQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

export type GeocodeSearchQuery = z.infer<typeof geocodeSearchQuerySchema>;
export type GeocodeReverseQuery = z.infer<typeof geocodeReverseQuerySchema>;
