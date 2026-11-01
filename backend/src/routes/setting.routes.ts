import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', asyncHandler(settingsController.getPublicSettings));

export default router;
