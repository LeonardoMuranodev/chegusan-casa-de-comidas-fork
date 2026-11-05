import { Request, Response } from 'express';
import * as orderStatusService from '../services/orderStatus.service';

/**
 * Catálogo de estados de pedido (público).
 *
 * Devuelve todos los estados con sus transiciones: lo consumen la UI de
 * seguimiento, los filtros del panel de pedidos y el detalle de pedido para
 * saber qué estados ofrecer.
 *
 * Se incluyen los inactivos (con isActive: false) porque un pedido puede estar
 * exactamente en uno de ellos: filtrarlos acá los borraba de la UI y el
 * pedido quedaba sin transiciones posibles (trabado). Que un estado esté
 * inactivo significa que no se ofrece en filtros ni como paso nuevo del
 * flujo, no que los pedidos ahí no puedan avanzar.
 */
export const listPublicOrderStatuses = async (_req: Request, res: Response) => {
  const config = await orderStatusService.getOrderStatusConfig();
  const data = config.statuses.map((s) => ({
    id: s.id,
    name: s.name,
    color: s.color,
    sortOrder: s.sortOrder,
    isTerminal: s.isTerminal,
    isCancellation: s.isCancellation,
    clientCancellable: s.clientCancellable,
    isActive: s.isActive,
    isInitial: s.isInitial,
    isCompleted: s.isCompleted,
    triggersDeliveryEta: s.triggersDeliveryEta,
    isArchived: s.isArchived,
    transitions: config.transitions.get(s.name) ?? [],
  }));
  res.json({ data });
};

// --- Admin ---

export const listOrderStatuses = async (_req: Request, res: Response) => {
  const data = await orderStatusService.listOrderStatuses();
  res.json({ data });
};

export const getOrderStatus = async (req: Request, res: Response) => {
  const data = await orderStatusService.getOrderStatusById(req.params.id);
  res.json({ data });
};

export const createOrderStatus = async (req: Request, res: Response) => {
  const data = await orderStatusService.createOrderStatus(req.body);
  res.status(201).json({ data });
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  const data = await orderStatusService.updateOrderStatus(req.params.id, req.body);
  res.json({ data });
};

export const setOrderStatusActive = async (req: Request, res: Response) => {
  const data = await orderStatusService.setOrderStatusActive(req.params.id, req.body);
  res.json({ data });
};

export const deleteOrderStatus = async (req: Request, res: Response) => {
  await orderStatusService.removeOrderStatus(req.params.id);
  res.status(204).send();
};

export const restoreOrderStatus = async (req: Request, res: Response) => {
  const data = await orderStatusService.restoreOrderStatus(req.params.id);
  res.json({ data });
};
