import { z } from 'zod';

export const imageScopeSchema = z.enum([
  'products',
  'categories',
  'promotions',
  'branches',
  'avatars',
]);

export type ImageScope = z.infer<typeof imageScopeSchema>;
