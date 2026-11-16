import { v4 as uuidv4 } from 'uuid';
import pinoHttp from 'pino-http';
import { logger } from '../utils/logger';
import { Request, Response, NextFunction } from 'express';

// Extendemos Request de Express para asegurar que TypeScript reconozca reqId
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Express se augmenta mediante su namespace global.
  namespace Express {
    interface Request {
      reqId: string;
    }
  }
}

// Pino-http maneja automáticamente el logging de entrada y salida (req/res)
// y adjunta el logger instanciado a req.log
export const loggerMiddleware = pinoHttp({
  logger,
  autoLogging: {
    // No saturar los logs con los healthchecks periódicos de Docker
    ignore: (req) => req.headers['user-agent'] === 'node' && req.url === '/api/products',
  },
  customLogLevel: function (_req, res, err) {
    if (res.statusCode >= 500 || err) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  customSuccessMessage: function (req, res, responseTime) {
    return `HTTP ${req.method} ${req.url} -> ${res.statusCode} (${responseTime}ms)`;
  },
  genReqId: function (req, res) {
    // Si ya existe un header de tracking, lo usamos, si no generamos UUID v4
    const existingId = req.id ?? req.headers['x-request-id'];
    if (existingId) return existingId;
    const id = uuidv4();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  customProps: function (req, res) {
    // Adjuntamos datos limpios de primer nivel para facilitar métricas en Grafana/Loki
    return {
      reqId: req.id,
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
    };
  },
});

// Middleware extra simple para hacer el reqId accesible directamente desde req.reqId
export const attachReqId = (req: Request, res: Response, next: NextFunction) => {
  req.reqId = req.id as string;
  next();
};
