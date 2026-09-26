import { Router } from 'express';
import { requireAuth, checkUserExistsById } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import * as addressController from '../controllers/address.controller';

const router = Router();

router.use(requireAuth, checkUserExistsById);

router.get('/', asyncHandler(addressController.listMyAddresses));
router.post('/', asyncHandler(addressController.createMyAddress));
router.put('/:id', asyncHandler(addressController.updateMyAddress));
router.delete('/:id', asyncHandler(addressController.deleteMyAddress));
router.patch('/:id/main', asyncHandler(addressController.setMyMainAddress));

export default router;
