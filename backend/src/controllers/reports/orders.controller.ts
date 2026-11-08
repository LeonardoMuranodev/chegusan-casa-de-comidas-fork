import { Request, Response } from 'express';
import {
  getOrdersByBranch,
  getOrdersByStatus,
  getOrdersByDay,
  getAvgDeliveryTime,
  getOrderStatusTimes,
  getCancelledOrders,
} from '../../services/reports/orders.reports';
import type {
  OrdersByBranchQuery,
  OrdersByStatusQuery,
  OrdersByDayQuery,
  AvgDeliveryTimeQuery,
  OrderStatusTimesQuery,
  CancelledOrdersQuery,
} from '../../schemas/reports/orders.schema';

export const getOrdersByBranchController = async (req: Request, res: Response) => {
  const result = await getOrdersByBranch(req.query as unknown as OrdersByBranchQuery);
  res.json(result);
};

export const getOrdersByStatusController = async (req: Request, res: Response) => {
  const result = await getOrdersByStatus(req.query as unknown as OrdersByStatusQuery);
  res.json(result);
};

export const getOrdersByDayController = async (req: Request, res: Response) => {
  const result = await getOrdersByDay(req.query as unknown as OrdersByDayQuery);
  res.json(result);
};

export const getAvgDeliveryTimeController = async (req: Request, res: Response) => {
  const result = await getAvgDeliveryTime(req.query as unknown as AvgDeliveryTimeQuery);
  res.json(result);
};

export const getOrderStatusTimesController = async (req: Request, res: Response) => {
  const result = await getOrderStatusTimes(req.query as unknown as OrderStatusTimesQuery);
  res.json(result);
};

export const getCancelledOrdersController = async (req: Request, res: Response) => {
  const result = await getCancelledOrders(req.query as unknown as CancelledOrdersQuery);
  res.json(result);
};