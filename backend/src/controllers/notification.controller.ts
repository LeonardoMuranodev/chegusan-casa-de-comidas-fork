import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import * as notificationService from '../services/notification.service';
import { ListNotificationsQuery } from '../schemas/notification.schema';

export const listNotifications = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const result = await notificationService.listUserNotifications(
    user,
    req.query as unknown as ListNotificationsQuery,
  );
  res.json(result);
};

export const markAsRead = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const result = await notificationService.markAsRead(req.params.id, user);
  res.json({ data: result });
};

export const markAllAsRead = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const result = await notificationService.markAllAsRead(user);
  res.json(result);
};
