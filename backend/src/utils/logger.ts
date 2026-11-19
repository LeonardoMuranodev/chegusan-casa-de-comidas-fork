import pino from 'pino';
import { env } from '../config/env';

export const logger = pino({
  level: env.logLevel,
  // En producción o dentro de Docker emite JSON crudo de una sola línea para que Loki lo parsee.
  // Solo usa pino-pretty cuando se ejecuta manualmente fuera de Docker y no sea producción.
  transport:
    env.isProduction || process.env.DOCKER === 'true' || process.env.LOG_FORMAT === 'json'
      ? undefined
      : {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
  formatters: {
    // A Grafana Loki le viene mejor leer los niveles como texto en lugar de números
    level: (label) => {
      return { level: label };
    },
  },
});
