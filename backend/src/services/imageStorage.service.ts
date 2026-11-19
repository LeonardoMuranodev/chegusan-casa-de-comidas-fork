import { randomUUID } from 'crypto';
import { env } from '../config/env';
import { getSupabaseClient } from '../config/supabase';
import type { ImageScope } from '../schemas/upload.schema';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

export interface UploadedImage {
  url: string;
  path: string;
}

export const uploadImage = async (
  file: Express.Multer.File,
  scope: ImageScope,
): Promise<UploadedImage> => {
  const extension = EXTENSIONS[file.mimetype];
  if (!extension) {
    throw new ApiError(
      'INVALID_IMAGE_TYPE',
      'Formato de imagen no permitido. Usá JPG, PNG, WebP, AVIF o GIF.',
      400,
    );
  }

  const path = `${scope}/${randomUUID()}.${extension}`;
  const supabase = getSupabaseClient();
  const { error } = await supabase.storage
    .from(env.supabase.imagesBucket)
    .upload(path, file.buffer, {
      contentType: file.mimetype,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new ApiError('IMAGE_UPLOAD_FAILED', 'No se pudo subir la imagen.', 500);
  }

  const { data } = supabase.storage
    .from(env.supabase.imagesBucket)
    .getPublicUrl(path);

  return { url: data.publicUrl, path };
};

const publicPathPrefix = (): string =>
  `/storage/v1/object/public/${env.supabase.imagesBucket}/`;

export const isManagedImageUrl = (url: string | null | undefined): boolean => {
  if (!url || !env.supabase.url) return false;
  try {
    const base = new URL(env.supabase.url);
    const parsed = new URL(url);
    return parsed.origin === base.origin && parsed.pathname.startsWith(publicPathPrefix());
  } catch {
    return false;
  }
};

export const getPathFromImageUrl = (url: string): string | null => {
  if (!isManagedImageUrl(url)) return null;
  try {
    const parsed = new URL(url);
    return decodeURIComponent(parsed.pathname.slice(publicPathPrefix().length));
  } catch {
    return null;
  }
};

export const deleteImageByPath = async (path: string): Promise<void> => {
  if (!path || !env.supabase.url || !env.supabase.serviceRoleKey) return;
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.storage
      .from(env.supabase.imagesBucket)
      .remove([path]);
    if (error) logger.warn({ path, message: error.message }, 'No se pudo borrar imagen de Storage');
  } catch (error) {
    logger.warn({ path, err: error }, 'No se pudo borrar imagen de Storage');
  }
};

export const deleteImageByUrl = async (url: string | null | undefined): Promise<void> => {
  const path = url ? getPathFromImageUrl(url) : null;
  if (path) await deleteImageByPath(path);
};
