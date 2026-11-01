import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller';
import { optionalAuth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', asyncHandler(settingsController.getPublicSettings));
router.get('/birthday-status', optionalAuth, asyncHandler(settingsController.getBirthdayStatus));

export default router;
