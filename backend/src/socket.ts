import http from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import cookie from 'cookie';
import { verifyAccessToken } from './utils/jwt';
import { logger } from './utils/logger';
import { env } from './config/env';
import { Notification, NotificationType } from './models/Notification';
import { resolveRegionalBranch } from './services/adminScope.service';
import { ROLES } from './constants/roles';

let io: SocketIOServer | null = null;

export interface NotificationPayload {
  title: string;
  message: string;
  type: NotificationType;
  link?: string | null;
  metadata?: Record<string, unknown> | null;
  branchId?: string | null;
}

export type PromotionChangeAction = 'created' | 'updated' | 'deleted';

export interface PromotionChangedPayload {
  action: PromotionChangeAction;
  promotionId: string;
}

export const initSocket = (server: http.Server): SocketIOServer => {
  const allowedOrigin = env.frontendUrl;

  io = new SocketIOServer(server, {
    cors: {
      origin: [allowedOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Middleware de autenticación: soporta token explícito en handshake.auth, cookie httpOnly o query
  io.use((socket: Socket, next) => {
    try {
      let token: string | undefined = undefined;

      // 1. Token explícito en handshake auth (método estándar de Socket.IO, independiente de cookies)
      if (socket.handshake.auth && socket.handshake.auth.token) {
        token = socket.handshake.auth.token;
      }

      // 2. Token en cookie
      if (!token && socket.handshake.headers.cookie) {
        const parsed = cookie.parse(socket.handshake.headers.cookie);
        token = parsed.accessToken;
      }

      // 3. Token en query params
      if (!token && socket.handshake.query && socket.handshake.query.token) {
        token = socket.handshake.query.token as string;
      }

      if (token) {
        const payload = verifyAccessToken(token);
        socket.data.user = payload;
        logger.info({ userId: payload.id, rol: payload.rol }, '[Socket] Handshake autenticado correctamente');
      } else {
        logger.debug('[Socket] Conexión sin token en handshake, iniciando como invitado');
      }
    } catch {
      logger.debug('[Socket] Token inválido o expirado en handshake, continuando como invitado');
    }
    next();
  });

  const joinUserRooms = async (
    socket: Socket,
    user: { id: string; rol: string },
    source: 'handshake' | 'dynamic',
  ) => {
    if (user.rol === ROLES.ADMIN) {
      socket.join('admins');
      logger.info(
        { userId: user.id, socketId: socket.id },
        `[Socket] Administrador unido a sala "admins" (${source})`,
      );
      return;
    }

    if (user.rol === ROLES.REGIONAL_ADMIN) {
      const branch = await resolveRegionalBranch(user.id);
      if (branch) {
        socket.join(`branch_admins_${branch.id}`);
        logger.info(
          { userId: user.id, branchId: branch.id, socketId: socket.id },
          `[Socket] Administrador regional unido a su sala de sucursal (${source})`,
        );
      }
      socket.join(`user_${user.id}`);
      return;
    }

    socket.join(`user_${user.id}`);
    socket.join('clients');
    logger.info(
      { userId: user.id, socketId: socket.id },
      `[Socket] Cliente unido a su sala personal (${source})`,
    );
  };

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as { id: string; rol: string } | undefined;

    if (user) {
      void joinUserRooms(socket, user, 'handshake').catch((err) => {
        logger.error({ err, userId: user.id }, '[Socket] Error al asignar salas del usuario');
      });
    } else {
      socket.join('clients');
      logger.info({ socketId: socket.id }, '[Socket] Invitado conectado a sala "clients"');
    }

    // Permite autenticación posterior si el cliente obtiene token tras conectar
    socket.on('authenticate', async (data: { token?: string }) => {
      if (!data?.token) return;
      try {
        const payload = verifyAccessToken(data.token);
        socket.data.user = payload;
        await joinUserRooms(socket, payload, 'dynamic');
        socket.emit('authenticated', { role: payload.rol, userId: payload.id });
      } catch (err) {
        logger.warn({ err }, '[Socket] Error al procesar evento authenticate');
      }
    });

    socket.on('disconnect', () => {
      logger.debug({ socketId: socket.id }, '[Socket] Conexión cerrada');
    });
  });

  logger.info('[Socket] Servidor de WebSockets inicializado.');
  return io;
};

export const getIO = (): SocketIOServer | null => io;

/**
 * Emite y persiste una notificación para todos los administradores.
 */
export const notifyAdmin = async (payload: NotificationPayload) => {
  try {
    const notification = await Notification.create({
      title: payload.title,
      message: payload.message,
      type: payload.type,
      link: payload.link || null,
      metadata: payload.metadata || null,
      role: 'administrador',
      userId: null,
      branchId: payload.branchId || null,
      isRead: false,
    });

    if (io) {
      io.to('admins').emit('notification:new', notification.toJSON());
      if (payload.branchId) {
        io.to(`branch_admins_${payload.branchId}`).emit('notification:new', notification.toJSON());
      }
      logger.info(
        { id: notification.id, title: notification.title, branchId: payload.branchId },
        '[Socket] Notificación emitida a administradores',
      );
    }

    return notification;
  } catch (err) {
    logger.error({ err }, '[Socket] Error al emitir/guardar notificación para admin');
    return null;
  }
};

/**
 * Emite y persiste una notificación para un usuario específico.
 */
export const notifyUser = async (userId: string, payload: NotificationPayload) => {
  try {
    const notification = await Notification.create({
      title: payload.title,
      message: payload.message,
      type: payload.type,
      link: payload.link || null,
      metadata: payload.metadata || null,
      userId,
      isRead: false,
    });

    if (io) {
      io.to(`user_${userId}`).emit('notification:new', notification.toJSON());
      logger.info({ id: notification.id, userId }, '[Socket] Notificación emitida a sala personal de usuario');
    }

    return notification;
  } catch (err) {
    logger.error({ err, userId }, '[Socket] Error al emitir/guardar notificación para usuario');
    return null;
  }
};

/**
 * Emite y persiste una notificación pública / para clientes (ej. promociones).
 */
export const notifyClients = async (payload: NotificationPayload) => {
  try {
    const notification = await Notification.create({
      title: payload.title,
      message: payload.message,
      type: payload.type,
      link: payload.link || null,
      metadata: payload.metadata || null,
      userId: null,
      role: null,
      isRead: false,
    });

    if (io) {
      io.to('clients').emit('notification:new', notification.toJSON());
      logger.info({ id: notification.id }, '[Socket] Notificación emitida a sala "clients"');
    }

    return notification;
  } catch (err) {
    logger.error({ err }, '[Socket] Error al emitir/guardar notificación para clientes');
    return null;
  }
};

/**
 * Avisa a clientes y administradores que una promoción cambió para que
 * invaliden sus cachés. No persiste notificación: es sólo sincronización.
 */
export const broadcastPromotionChange = (
  promotionId: string,
  action: PromotionChangeAction,
): void => {
  if (!io) return;

  try {
    const payload: PromotionChangedPayload = { promotionId, action };
    io.to('clients').to('admins').emit('promotion:changed', payload);
    logger.info({ promotionId, action }, '[Socket] Evento promotion:changed emitido');
  } catch (err) {
    logger.error({ err, promotionId, action }, '[Socket] Error al emitir promotion:changed');
  }
};
/**
 * Emite evento reactivo a clientes y admins cuando la configuración del sistema cambia.
 */
export const broadcastSettingsUpdate = (settings: Record<string, unknown>): void => {
  if (!io) return;
  try {
    io.to('clients').to('admins').emit('settings:updated', settings);
    logger.info('[Socket] Evento settings:updated emitido');
  } catch (err) {
    logger.error({ err }, '[Socket] Error al emitir settings:updated');
  }
};

export interface StockUpdatedPayload {
  productIds: string[];
  branchId?: string;
  reason:
    | 'order_created'
    | 'order_cancelled'
    | 'stock_manual_update'
    | 'ingredient_stock_update'
    | 'ingredient_branch_update'
    | 'product_recipe_update';
}

/**
 * Avisa a clientes y administradores que el stock de uno o más productos cambió
 * (por compra, cancelación o ajuste de inventario) para que invaliden sus cachés
 * de inmediato sin necesidad de polling.
 */
export const broadcastStockUpdate = (payload: StockUpdatedPayload): void => {
  if (!io) return;

  try {
    io.to('clients').to('admins').emit('stock:updated', payload);
    logger.info(
      { productIds: payload.productIds, branchId: payload.branchId, reason: payload.reason },
      '[Socket] Evento stock:updated emitido',
    );
  } catch (err) {
    logger.error({ err, payload }, '[Socket] Error al emitir stock:updated');
  }
};
