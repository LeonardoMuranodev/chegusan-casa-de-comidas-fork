import { Request, Response } from 'express';
import * as couponService from '../services/coupon.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import type { AdminScopeRequest } from '../middlewares/adminScope.middleware';
import {
  couponParamsSchema,
  couponQuerySchema,
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from '../schemas/coupon.schema';

export const listAdminCoupons = async (req: Request, res: Response) => {
  const query = couponQuerySchema.parse(req.query);
  const data = await couponService.listCoupons(
    query,
    (req as unknown as AdminScopeRequest).adminScope,
  );
  res.json({ data });
};

export const getAdminCoupon = async (req: Request, res: Response) => {
  const { id } = couponParamsSchema.parse(req.params);
  const data = await couponService.getCouponById(
    id,
    (req as unknown as AdminScopeRequest).adminScope,
  );
  res.json({ data });
};

export const createAdminCoupon = async (req: Request, res: Response) => {
  const input = createCouponSchema.parse(req.body);
  const data = await couponService.createCoupon(
    input,
    (req as unknown as AdminScopeRequest).adminScope,
  );
  res.status(201).json({ data });
};

export const updateAdminCoupon = async (req: Request, res: Response) => {
  const { id } = couponParamsSchema.parse(req.params);
  const input = updateCouponSchema.parse(req.body);
  const data = await couponService.updateCoupon(
    id,
    input,
    (req as unknown as AdminScopeRequest).adminScope,
  );
  res.json({ data });
};

export const toggleAdminCoupon = async (req: Request, res: Response) => {
  const { id } = couponParamsSchema.parse(req.params);
  const data = await couponService.toggleCouponActive(
    id,
    (req as unknown as AdminScopeRequest).adminScope,
  );
  res.json({ data });
};

export const deleteAdminCoupon = async (req: Request, res: Response) => {
  const { id } = couponParamsSchema.parse(req.params);
  const data = await couponService.deleteCoupon(
    id,
    (req as unknown as AdminScopeRequest).adminScope,
  );
  res.json({ data });
};

export const validateClientCoupon = async (req: AuthRequest, res: Response) => {
  const input = validateCouponSchema.parse(req.body);
  const data = await couponService.validateCoupon(input, req.user?.id);
  res.json({ data });
};
