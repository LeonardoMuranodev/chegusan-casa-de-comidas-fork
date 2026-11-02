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

export const createOrder = async (req: Request, res: Response) => {
  const userId = (req as unknown as { user?: { id: string } }).user?.id;
  const order = await orderService.createOrder(req.body, userId);
  res.status(201).json({ data: order });
};

export const previewEstimate = async (req: Request, res: Response) => {
  const userId = (req as unknown as { user?: { id: string } }).user?.id;
  const estimate = await orderService.previewEstimate(req.body as EstimatePreviewInput, userId);
  res.json({ data: estimate });
};

export const getOrderStats = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string; branchId?: string } }).user;
  const isAdmin = user?.rol === 'administrador' || user?.rol === 'administrador regional';
  const stats = await orderService.getOrderStats(user?.id, isAdmin);
  res.json({ data: stats });
};

export const getTopProducts = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string } }).user;
  const isAdmin = user?.rol === 'administrador' || user?.rol === 'administrador regional';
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
    isAdmin,
    period,
    month,
    week,
  );
  res.json({ data: products });
};

export const listOrders = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string; branchId?: string } }).user;
  const isAdmin = user?.rol === 'administrador' || user?.rol === 'administrador regional';
  const query = req.query as unknown as ListOrdersQuery;
  if (user?.rol === 'administrador regional' && user.branchId) {
    query.branchId = user.branchId;
  }
  const result = await orderService.listOrders(query, user?.id, isAdmin);
  res.json(result);
};

export const getOrder = async (req: Request, res: Response) => {
  const user = (req as unknown as { user?: { id: string; rol?: string; branchId?: string } }).user;
  const isAdmin = user?.rol === 'administrador' || user?.rol === 'administrador regional';
  const order = await orderService.getOrderById(req.params.id, user?.id, isAdmin);
  if (user?.rol === 'administrador regional' && user.branchId && (order as unknown as { branchId?: string }).branchId !== user.branchId) {
    throw new ApiError('FORBIDDEN', 'No tenés permisos sobre esta sucursal.', 403);
  }
  res.json({ data: order });
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  const { status, reason } = req.body as UpdateOrderStatusInput;
  const order = await orderService.updateOrderStatus(
    req.params.id,
    status,
    reason,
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
