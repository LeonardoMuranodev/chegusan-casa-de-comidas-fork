import type { NextFunction, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.middleware';
import { ROLES } from '../constants/roles';
import { imageScopeSchema } from '../schemas/upload.schema';
import * as imageStorage from '../services/imageStorage.service';
import { ApiError } from '../utils/ApiError';

export const uploadImage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const parsedScope = imageScopeSchema.safeParse(req.body?.scope);
    if (!parsedScope.success) {
      throw new ApiError('INVALID_IMAGE_SCOPE', 'El tipo de imagen no es válido.', 400);
    }

    const isPanelUser = req.user?.rol === ROLES.ADMIN || req.user?.rol === ROLES.REGIONAL_ADMIN;
    if (parsedScope.data !== 'avatars' && !isPanelUser) {
      throw new ApiError('FORBIDDEN', 'Mala gestión de permisos para tu rol.', 403);
    }

    if (parsedScope.data === 'branches' && req.user?.rol !== ROLES.ADMIN) {
      throw new ApiError('FORBIDDEN', 'Solo el administrador general puede gestionar imágenes de sucursales.', 403);
    }

    if (!req.file) {
      throw new ApiError('IMAGE_REQUIRED', 'Debe enviar un archivo de imagen.', 400);
    }

    const image = await imageStorage.uploadImage(req.file, parsedScope.data);
    res.status(201).json({ data: image });
  } catch (error) {
    next(error);
  }
};
