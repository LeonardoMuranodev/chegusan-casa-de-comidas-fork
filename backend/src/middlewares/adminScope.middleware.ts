import { NextFunction, Response } from 'express';
import { PANEL_ROLES, ROLES } from '../constants/roles';
import {
  AdminScope,
  assertBranchAccess,
  resolveAdminScope,
} from '../services/adminScope.service';
import { ApiError } from '../utils/ApiError';
import type { AuthRequest } from './auth.middleware';

export interface AdminScopeRequest extends AuthRequest {
  adminScope?: AdminScope;
}

export const requirePanelRole = (
  req: AdminScopeRequest,
  res: Response,
  next: NextFunction,
) => {
  const role = req.dbUser?.role?.name ?? req.user?.rol;
  if (!req.user) {
    return res
      .status(401)
      .json({ error: { code: 'UNAUTHORIZED', message: 'No autenticado.' } });
  }
  if (!role || !PANEL_ROLES.includes(role)) {
    return res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'Mala gestión de permisos para tu rol.',
      },
    });
  }
  next();
};

export const attachAdminScope = async (
  req: AdminScopeRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.dbUser) {
      throw new ApiError('UNAUTHORIZED', 'No autenticado.', 401);
    }
    req.adminScope = await resolveAdminScope(req.dbUser);
    next();
  } catch (error) {
    next(error);
  }
};

export const globalAdminOnly = (
  req: AdminScopeRequest,
  res: Response,
  next: NextFunction,
) => {
  const role = req.dbUser?.role?.name ?? req.user?.rol;
  if (role !== ROLES.ADMIN) {
    return res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'Esta sección está reservada al administrador general.',
      },
    });
  }
  next();
};

export const validateBranchScope = (
  req: AdminScopeRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const branchId =
      req.params.branchId ??
      (typeof req.query.branchId === 'string' ? req.query.branchId : undefined);
    assertBranchAccess(req.adminScope, branchId);
    next();
  } catch (error) {
    next(error);
  }
};

export const forceScopedBranchQuery = (
  req: AdminScopeRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    if (req.adminScope?.type === 'branch') {
      const requested =
        typeof req.query.branchId === 'string'
          ? req.query.branchId
          : undefined;
      if (requested) assertBranchAccess(req.adminScope, requested);
      req.query.branchId = req.adminScope.branchId;
    }
    next();
  } catch (error) {
    next(error);
  }
};
