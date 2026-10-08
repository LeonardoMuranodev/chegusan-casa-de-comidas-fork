import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import * as addressService from '../services/address.service';
import { logger } from '../utils/logger';

export const listMyAddresses = async (req: AuthRequest, res: Response) => {
  const userId = res.locals.user.id;
  const addresses = await addressService.listUserAddresses(userId);
  return res.json(addresses);
};

export const createMyAddress = async (req: AuthRequest, res: Response) => {
  const userId = res.locals.user.id;
  logger.info({ reqId: req.reqId, userId, body: req.body }, 'Usuario solicitando crear una nueva dirección');
  const address = await addressService.createAddress(userId, req.body);
  logger.info({ reqId: req.reqId, addressId: address.id }, 'Dirección creada exitosamente');
  return res.status(201).json(address);
};

export const updateMyAddress = async (req: AuthRequest, res: Response) => {
  const userId = res.locals.user.id;
  const addressId = req.params.id;
  const address = await addressService.updateAddress(userId, addressId, req.body);
  return res.json(address);
};

export const deleteMyAddress = async (req: AuthRequest, res: Response) => {
  const userId = res.locals.user.id;
  const addressId = req.params.id;
  await addressService.removeAddress(userId, addressId);
  return res.json({ message: 'Dirección eliminada' });
};

export const setMyMainAddress = async (req: AuthRequest, res: Response) => {
  const userId = res.locals.user.id;
  const addressId = req.params.id;
  const address = await addressService.setMainAddress(userId, addressId);
  return res.json(address);
};
