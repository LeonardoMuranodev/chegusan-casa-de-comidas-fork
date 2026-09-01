import { Request, Response } from 'express';
import { ListOrdersQuery } from '../schemas/order.schema';
import * as orderService from '../services/order.service';

export const createOrder = async (req: Request, res: Response) => {
  const order = await orderService.createOrder(req.body);
  res.status(201).json({ data: order });
};

export const listOrders = async (req: Request, res: Response) => {
  const result = await orderService.listOrders(req.query as unknown as ListOrdersQuery);
  res.json(result);
};

export const getOrder = async (req: Request, res: Response) => {
  const order = await orderService.getOrderById(req.params.id);
  res.json({ data: order });
};
