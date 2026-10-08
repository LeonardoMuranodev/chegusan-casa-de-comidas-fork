import { z } from 'zod';

/**
 * Parámetros de consulta de los reportes de productos por unidades vendidas.
 *
 * La dirección del ranking no es un parámetro: cada endpoint expone una
 * dirección fija ("más vendidos" descendente, "menos vendidos" ascendente) y
 * se deriva de la ruta, no de lo que mande el cliente.
 */
export const reportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type ReportQuery = z.infer<typeof reportQuerySchema>;