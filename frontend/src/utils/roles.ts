export const ROLES = {
  ADMIN: "administrador",
  REGIONAL_ADMIN: "administrador regional",
  CUSTOMER: "usuario",
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const PANEL_ROLES: RoleName[] = [ROLES.ADMIN, ROLES.REGIONAL_ADMIN];

export const isPanelRole = (role?: string | null): boolean =>
  Boolean(role && PANEL_ROLES.includes(role as RoleName));

export const isGlobalAdmin = (role?: string | null): boolean =>
  role === ROLES.ADMIN;

export const isRegionalAdmin = (role?: string | null): boolean =>
  role === ROLES.REGIONAL_ADMIN;

export const getRoleLabel = (role?: string | null): string => {
  if (role === ROLES.ADMIN) return "Admin";
  if (role === ROLES.REGIONAL_ADMIN) return "Admin regional";
  return "Usuario";
};
