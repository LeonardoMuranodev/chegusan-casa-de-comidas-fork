import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError';

interface ErrorLike {
  name?: string;
  message?: string;
  parent?: { code?: string };
  original?: { code?: string };
}

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  if (err instanceof ZodError) {
    const issues = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }));
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Datos inválidos', issues } });
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
    return;
  }

  const e = err as ErrorLike;
  if (e.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({
      error: { code: 'CONFLICT', message: 'El recurso ya existe o duplica un valor unico.' },
    });
    return;
  }
  if (e.name === 'SequelizeForeignKeyConstraintError') {
    res.status(400).json({
      error: { code: 'FOREIGN_KEY_VIOLATION', message: 'Referencia a un recurso inexistente.' },
    });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor.' } });
};