export const ROLES = {
  ADMIN: 'administrador',
  REGIONAL_ADMIN: 'administrador regional',
  USER: 'usuario',
  DELIVERY: 'delivery',
} as const;

export const PANEL_ROLES: string[] = [ROLES.ADMIN, ROLES.REGIONAL_ADMIN];
