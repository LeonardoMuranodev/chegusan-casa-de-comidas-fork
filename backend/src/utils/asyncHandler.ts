import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Request con genéricos abiertos: sirve como cota para handlers que declaran
 * un `query`/`body` concreto ya validado por el middleware.
 */
type AnyRequest = Request<unknown, unknown, unknown, unknown, Record<string, unknown>>;

type AsyncRouteHandler<TReq extends AnyRequest> = (
  req: TReq,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;

export const asyncHandler = <TReq extends AnyRequest = Request>(
  fn: AsyncRouteHandler<TReq>,
): RequestHandler => {
  return (req, res, next) => {
    // Express tipa el request de forma genérica; el handler concreto ya fue
    // validado por el middleware de validación antes de llegar acá.
    void fn(req as unknown as TReq, res, next).catch(next);
  };
};
