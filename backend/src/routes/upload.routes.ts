import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { uploadSingleImage } from '../uploads';
import { uploadImage } from '../controllers/upload.controller';

const router = Router();

router.post('/image', requireAuth, uploadSingleImage, uploadImage);

export default router;
