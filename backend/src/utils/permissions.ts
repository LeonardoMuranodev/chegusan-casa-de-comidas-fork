import { ApiError } from './ApiError';

export const FULL_ADMIN_ROLE = 'administrador';
export const REGIONAL_ADMIN_ROLE = 'administrador regional';

export const isAdminRole = (rol?: string) =>
  rol === FULL_ADMIN_ROLE || rol === REGIONAL_ADMIN_ROLE;

export const isFullAdmin = (rol?: string) => rol === FULL_ADMIN_ROLE;

export const isRegionalAdmin = (rol?: string) => rol === REGIONAL_ADMIN_ROLE;

export const assertBranchAccess = (user: { rol?: string; branchId?: string } | undefined, branchId?: string | null) => {
  if (!user) throw new ApiError('UNAUTHORIZED', 'No autenticado.', 401);
  if (isFullAdmin(user.rol)) return;
  if (isRegionalAdmin(user.rol) && branchId && user.branchId === branchId) return;
  throw new ApiError('FORBIDDEN', 'No tenés permisos sobre esta sucursal.', 403);
};

export const assertFullAdmin = (user: { rol?: string } | undefined) => {
  if (!user || !isFullAdmin(user.rol)) {
    throw new ApiError('FORBIDDEN', 'Acción reservada a administradores.', 403);
  }
};