import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { uploadSingleImage } from '../uploads';
import { uploadImage } from '../controllers/upload.controller';

const router = Router();

/**
 * @swagger
 * /uploads/image:
 *   post:
 *     tags: [Uploads]
 *     summary: Subir una imagen a Supabase Storage
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *               - scope
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Archivo de imagen (JPEG, PNG, WebP, AVIF o GIF, máx. 5MB)
 *               scope:
 *                 type: string
 *                 enum: [products, categories, promotions, branches, avatars]
 *                 description: Ámbito o carpeta destino de la imagen
 *     responses:
 *       201:
 *         description: Imagen subida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     url: { type: string, format: uri }
 *                     path: { type: string }
 *       400:
 *         description: Archivo no válido o tipo MIME no permitido
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol insuficiente para el ámbito seleccionado
 */
router.post('/image', requireAuth, uploadSingleImage, uploadImage);

export default router;
