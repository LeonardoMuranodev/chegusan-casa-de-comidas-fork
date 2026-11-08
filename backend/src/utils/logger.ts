import pino from 'pino';
import { env } from '../config/env';

export const logger = pino({
  level: env.logLevel,
  // En producción emite JSON crudo. En desarrollo formatea con pino-pretty.
  transport: env.isProduction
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
