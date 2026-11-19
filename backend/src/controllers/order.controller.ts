import { Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import {
  CancelOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
  EstimatePreviewInput,
} from '../schemas/order.schema';
import * as orderService from '../services/order.service';
import type { TopProductsPeriod } from '../services/order.service';
import type { AdminScopeRequest } from '../middlewares/adminScope.middleware';
import {
  AdminScope,
  isGlobalAdmin,
  isRegionalAdmin,
  resolveAdminScope,
} from '../services/adminScope.service';

const resolvePanelScope = async (
  req: Request,
): Promise<AdminScope | undefined> => {
  const typed = req as AdminScopeRequest;
  if (typed.adminScope) return typed.adminScope;
  if (
    typed.dbUser &&
    (isGlobalAdmin(typed.dbUser) || isRegionalAdmin(typed.dbUser))
  ) {
    return resolveAdminScope(typed.dbUser);
  }
  return undefined;
};

export const createOrder = async (req: Request, res: Response) => {
  const typed = req as AdminScopeRequest;
  if (typed.dbUser && isRegionalAdmin(typed.dbUser)) {
    throw new ApiError(
      'FORBIDDEN',
      'El administrador regional no puede realizar pedidos como cliente.',
      403,
    );
  }
  const userId = typed.user?.id;
  const order = await orderService.createOrder(req.body, userId);
  res.status(201).json({ data: order });
};

export const previewEstimate = async (req: Request, res: Response) => {
  const userId = (req as unknown as { user?: { id: string } }).user?.id;
  const estimate = await orderService.previewEstimate(req.body as EstimatePreviewInput, userId);
  res.json({ data: estimate });
};

export const getOrderStats = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string } }).user;
  const scope = await resolvePanelScope(req);
  const stats = await orderService.getOrderStats(user?.id, scope);
  res.json({ data: stats });
};

export const getTopProducts = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string } }).user;
  const scope = await resolvePanelScope(req);
  const limit = Math.min(Number(req.query.limit) || 8, 20);
  const rawPeriod = req.query.period as string | undefined;
  const period: TopProductsPeriod | undefined = ['day', 'week', 'month'].includes(
    rawPeriod ?? '',
  )
    ? (rawPeriod as TopProductsPeriod)
    : undefined;
  const month = req.query.month as string | undefined;
  const rawWeek = Number(req.query.week);
  const week =
    Number.isInteger(rawWeek) && rawWeek >= 1 && rawWeek <= 5 ? rawWeek : undefined;
  const products = await orderService.getTopProducts(
    limit,
    user?.id,
    scope,
    period,
    month,
    week,
  );
  res.json({ data: products });
};

export const listOrders = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string } }).user;
  const scope = await resolvePanelScope(req);
  const result = await orderService.listOrders(
    req.query as unknown as ListOrdersQuery,
    user?.id,
    scope,
  );
  res.json(result);
};

export const getOrder = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string } }).user;
  const scope = await resolvePanelScope(req);
  const order = await orderService.getOrderById(
    req.params.id,
    user?.id,
    scope,
  );
  res.json({ data: order });
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  const { status, reason } = req.body as UpdateOrderStatusInput;
  const scope = await resolvePanelScope(req);
  const order = await orderService.updateOrderStatus(
    req.params.id,
    status,
    reason,
    scope,
  );
  res.json({ data: order });
};

export const cancelOrder = async (req: Request, res: Response) => {
  const userId = (req as unknown as { user?: { id: string } }).user?.id;
  if (!userId) {
    throw new Error('cancelOrder requiere requireAuth: no hay usuario en la request.');
  }
  const { reason } = req.body as CancelOrderInput;
  const order = await orderService.cancelOrderByClient(
    req.params.id,
    userId,
    reason,
  );
  res.json({ data: order });
};
