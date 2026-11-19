import { Router } from 'express';
import * as couponController from '../controllers/coupon.controller';
import { optionalAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Endpoint cliente para validar cupón en el checkout
router.post('/validate', optionalAuth, asyncHandler(couponController.validateClientCoupon));

export default router;
