import { Op } from 'sequelize';
import { Notification } from '../models/Notification';
import { ApiError } from '../utils/ApiError';
import { findOrThrow } from '../utils/findOrThrow';
import { ListNotificationsQuery } from '../schemas/notification.schema';
import { resolveRegionalBranch } from './adminScope.service';
import { ROLES } from '../constants/roles';

interface AuthUser {
  id: string;
  rol: string;
}

const resolveRegionalBranchId = async (user: AuthUser): Promise<string | undefined> => {
  if (user.rol !== ROLES.REGIONAL_ADMIN) return undefined;
  const branch = await resolveRegionalBranch(user.id);
  if (!branch) {
    throw new ApiError(
      'REGIONAL_BRANCH_NOT_ASSIGNED',
      'Tu usuario no tiene una sucursal asignada.',
      403,
    );
  }
  return branch.id;
};

const buildBaseWhere = (
  user: AuthUser,
  branchId?: string,
): Record<string, unknown> => {
  if (user.rol === ROLES.ADMIN) {
    return {
      [Op.or]: [
        { role: ROLES.ADMIN },
        { role: ROLES.REGIONAL_ADMIN },
        { userId: user.id },
      ],
    };
  }

  if (user.rol === ROLES.REGIONAL_ADMIN) {
    return {
      [Op.or]: [
        { userId: user.id },
        { role: 'administrador', branchId },
      ],
    };
  }

  return {
    [Op.or]: [{ userId: user.id }, { [Op.and]: [{ userId: null }, { role: null }] }],
  };
};

const canAccessNotification = (
  notification: Notification,
  user: AuthUser,
  branchId?: string,
): boolean => {
  if (user.rol === ROLES.ADMIN) return true;
  if (notification.userId) return notification.userId === user.id;
  if (user.rol === ROLES.REGIONAL_ADMIN) {
    return notification.role === 'administrador' && notification.branchId === branchId;
  }
  return notification.role === null;
};

export const listUserNotifications = async (user: AuthUser, query: ListNotificationsQuery) => {
  const { limit = 20, onlyUnread } = query;
  const branchId = await resolveRegionalBranchId(user);
  const baseWhere = buildBaseWhere(user, branchId);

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
  const branchId = await resolveRegionalBranchId(user);

  if (!canAccessNotification(notification, user, branchId)) {
    throw new ApiError('FORBIDDEN', 'No tienes permiso para actualizar esta notificación.', 403);
  }

  await notification.update({ isRead: true });
  return notification;
};

export const markAllAsRead = async (user: AuthUser) => {
  const branchId = await resolveRegionalBranchId(user);
  const baseWhere = {
    ...buildBaseWhere(user, branchId),
    isRead: false,
  };

  await Notification.update({ isRead: true }, { where: baseWhere });
  return { success: true };
};
