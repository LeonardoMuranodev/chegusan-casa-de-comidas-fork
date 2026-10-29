import { z } from 'zod';

export const listNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  onlyUnread: z.enum(['true', 'false']).optional(),
});

export const notificationParamsSchema = z.object({
  id: z.string().uuid('ID de notificación inválido.'),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
