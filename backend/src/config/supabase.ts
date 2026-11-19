import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import { ApiError } from '../utils/ApiError';

let client: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient => {
  if (!env.supabase.url || !env.supabase.serviceRoleKey) {
    throw new ApiError(
      'STORAGE_NOT_CONFIGURED',
      'Storage de imágenes no configurado. Completá SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.',
      503,
    );
  }

  if (!client) {
    client = createClient(env.supabase.url, env.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return client;
};
