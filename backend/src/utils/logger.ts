import pino from 'pino';

const isProduction = process.env.NODE_ENV === 'production';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  // En producción emite JSON crudo. En desarrollo formatea con pino-pretty.
  transport: isProduction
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
