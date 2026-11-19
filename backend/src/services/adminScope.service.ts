import { Op } from 'sequelize';
import { Branch } from '../models/Branch';
import { Role } from '../models/Role';
import { User } from '../models/User';
import { ROLES } from '../constants/roles';
import { ApiError } from '../utils/ApiError';

export const FALLBACK_ADMIN_EMAIL = 'admin@chegusan.com';

export type AdminScope =
  | { type: 'global'; userId: string }
  | {
      type: 'branch';
      userId: string;
      branchId: string;
      branchName: string;
    };

const roleInclude = {
  model: Role,
  as: 'role',
  attributes: ['id', 'name'],
};

export const userRoleName = (user: User): string | null => user.role?.name ?? null;

export const isRegionalAdmin = (user: User): boolean =>
  userRoleName(user) === ROLES.REGIONAL_ADMIN;

export const isGlobalAdmin = (user: User): boolean =>
  userRoleName(user) === ROLES.ADMIN;

export const resolveFallbackAdmin = async (): Promise<User | null> => {
  return User.findOne({
    where: {
      email: { [Op.iLike]: FALLBACK_ADMIN_EMAIL },
      isActive: true,
    },
    include: [
      {
        ...roleInclude,
        where: { name: ROLES.ADMIN },
        required: true,
      },
    ],
  });
};

export const resolveRegionalBranch = async (userId: string) => {
  return Branch.findOne({
    where: { regionalAdminId: userId },
    attributes: ['id', 'name', 'isActive'],
  });
};

export const resolveAdminScope = async (user: User): Promise<AdminScope> => {
  if (isGlobalAdmin(user)) {
    return { type: 'global', userId: user.id };
  }

  if (!isRegionalAdmin(user)) {
    throw new ApiError(
      'FORBIDDEN',
      'Mala gestión de permisos para tu rol.',
      403,
    );
  }

  const branch = await resolveRegionalBranch(user.id);
  if (!branch) {
    throw new ApiError(
      'REGIONAL_BRANCH_NOT_ASSIGNED',
      'Tu usuario no tiene una sucursal asignada.',
      403,
    );
  }

  return {
    type: 'branch',
    userId: user.id,
    branchId: branch.id,
    branchName: branch.name,
  };
};

export const assertBranchAccess = (
  scope: AdminScope | undefined,
  branchId: string | null | undefined,
) => {
  if (!scope || scope.type === 'global') return;

  if (!branchId || branchId !== scope.branchId) {
    throw new ApiError(
      'BRANCH_SCOPE_FORBIDDEN',
      'No tenés acceso a los datos de esa sucursal.',
      403,
    );
  }
};

export const getScopedBranchId = (
  scope: AdminScope | undefined,
  requestedBranchId?: string | null,
): string | undefined => {
  if (!scope || scope.type === 'global') {
    return requestedBranchId ?? undefined;
  }

  assertBranchAccess(scope, requestedBranchId || scope.branchId);
  return scope.branchId;
};

export const getRegionalBranchId = (
  scope: AdminScope | undefined,
): string | undefined => (scope?.type === 'branch' ? scope.branchId : undefined);
