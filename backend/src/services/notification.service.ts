import { Op } from 'sequelize';
import { Notification } from '../models/Notification';
import { ApiError } from '../utils/ApiError';
import { findOrThrow } from '../utils/findOrThrow';
import { ListNotificationsQuery } from '../schemas/notification.schema';

interface AuthUser {
  id: string;
  rol: string;
}

export const listUserNotifications = async (user: AuthUser, query: ListNotificationsQuery) => {
  const { limit = 20, onlyUnread } = query;

  const baseWhere: Record<string, unknown> =
    (user.rol === 'administrador' || user.rol === 'administrador regional')
      ? {
          [Op.or]: [{ role: 'administrador' }, { role: 'administrador regional' }, { userId: user.id }],
        }
      : {
          [Op.or]: [{ userId: user.id }, { [Op.and]: [{ userId: null }, { role: null }] }],
        };

  const where: Record<string, unknown> = { ...baseWhere };
  if (onlyUnread === 'true') {
    where.isRead = false;
  }

  const [rows, unreadCount] = await Promise.all([
    Notification.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
    }),
    Notification.count({
      where: {
        ...baseWhere,
        isRead: false,
      },
    }),
  ]);

  return {
    data: rows,
    unreadCount,
  };
};

export const markAsRead = async (notificationId: string, user: AuthUser) => {
  const notification = await findOrThrow(Notification, notificationId, 'NOT_FOUND', 'Notificación no encontrada.', 404);

  // Verificar pertenencia si no es admin o si es personal de otro usuario
  if (user.rol !== 'administrador' && user.rol !== 'administrador regional' && notification.userId && notification.userId !== user.id) {
    throw new ApiError('FORBIDDEN', 'No tienes permiso para actualizar esta notificación.', 403);
  }

  await notification.update({ isRead: true });
  return notification;
};

export const markAllAsRead = async (user: AuthUser) => {
  const baseWhere: Record<string, unknown> =
    (user.rol === 'administrador' || user.rol === 'administrador regional')
      ? {
          [Op.or]: [{ role: 'administrador' }, { role: 'administrador regional' }, { userId: user.id }],
          isRead: false,
        }
      : {
          [Op.or]: [{ userId: user.id }, { [Op.and]: [{ userId: null }, { role: null }] }],
          isRead: false,
        };

  await Notification.update({ isRead: true }, { where: baseWhere });
  return { success: true };
};
