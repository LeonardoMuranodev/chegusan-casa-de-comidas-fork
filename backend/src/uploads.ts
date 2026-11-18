import multer from 'multer';
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from './utils/ApiError';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(
        new ApiError(
          'INVALID_IMAGE_TYPE',
          'Formato de imagen no permitido. Usá JPG, PNG, WebP, AVIF o GIF.',
          400,
        ),
      );
      return;
    }
    callback(null, true);
  },
});

export const uploadSingleImage = (req: Request, res: Response, next: NextFunction): void => {
  upload.single('file')(req, res, (error) => {
    if (error) {
      if (error instanceof ApiError) {
        next(error);
        return;
      }
      next(new ApiError('INVALID_IMAGE', 'El archivo enviado no es válido.', 400));
      return;
    }
    next();
  });
};
