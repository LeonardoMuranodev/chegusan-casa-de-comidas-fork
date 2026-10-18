import http from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import cookie from 'cookie';
import { verifyAccessToken } from './utils/jwt';
import { logger } from './utils/logger';
import { Notification, NotificationType } from './models/Notification';

let io: SocketIOServer | null = null;

export interface NotificationPayload {
  title: string;
  message: string;
  type: NotificationType;
  link?: string | null;
  metadata?: Record<string, unknown> | null;
}

export const initSocket = (server: http.Server): SocketIOServer => {
  const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';

  io = new SocketIOServer(server, {
    cors: {
      origin: [allowedOrigin, 'http://localhost:5173'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Middleware de autenticación segura por Cookie
  io.use((socket: Socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie;
      if (rawCookie) {
        const parsed = cookie.parse(rawCookie);
        const token = parsed.accessToken;
        if (token) {
          const payload = verifyAccessToken(token);
          socket.data.user = payload;
        }
      }
    } catch (err) {
      logger.debug('[Socket] Token inválido o ausente en handshake, continuando como invitado');
    }
    next();
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as { id: string; rol: string } | undefined;

    if (user) {
      if (user.rol === 'administrador') {
        socket.join('admins');
        logger.info({ userId: user.id, socketId: socket.id }, '[Socket] Administrador conectado a sala "admins"');
      } else {
        socket.join(`user_${user.id}`);
        socket.join('clients');
        logger.info({ userId: user.id, socketId: socket.id }, '[Socket] Cliente conectado a su sala personal');
      }
    } else {
      socket.join('clients');
      logger.info({ socketId: socket.id }, '[Socket] Invitado conectado a sala "clients"');
    }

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
      isRead: false,
    });

    if (io) {
      io.to('admins').emit('notification:new', notification.toJSON());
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
    }

    return notification;
  } catch (err) {
    logger.error({ err }, '[Socket] Error al emitir/guardar notificación para clientes');
    return null;
  }
};
