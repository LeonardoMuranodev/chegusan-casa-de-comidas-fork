import { z } from 'zod';

export const routePreviewQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  /** Sucursal de la que sale el reparto. Si no se indica, se elige la más cercana. */
  branchId: z.string().uuid().optional(),
});

export type RoutePreviewQuery = z.infer<typeof routePreviewQuerySchema>;
