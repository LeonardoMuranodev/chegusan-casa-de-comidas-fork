import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

type RequestSource = 'body' | 'params' | 'query';

export const validate =
  (schema: ZodSchema, source: RequestSource = 'body') =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    (req as Record<RequestSource, unknown>)[source] = parsed.data;
    next();
  };