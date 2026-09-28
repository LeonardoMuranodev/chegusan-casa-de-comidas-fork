export interface NavLinkItem {
  to: string;
  label: string;
  /** Solo visible para usuarios autenticados. */
  auth?: boolean;
  /** Visible en la barra desktop (todos salen en el menú mobile). */
  desktop?: boolean;
}

export const NAV_LINKS: NavLinkItem[] = [
  { to: "/", label: "Inicio", desktop: true },
  { to: "/catalogo", label: "Menú", desktop: true },
  { to: "/nosotros", label: "Nosotros", desktop: true },
  { to: "/pedidos", label: "Pedidos", auth: true, desktop: true },
  { to: "/carrito", label: "Carrito", auth: true },
  { to: "/perfil", label: "Mi perfil", auth: true },
  { to: "/reclamos", label: "Reclamos", auth: true },
];

export function isActivePath(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(path + "/");
}

// "/" solo coincide exacto (evita que Inicio quede activo en todas las rutas)
export function isRootActivePath(pathname: string, path: string): boolean {
  return path === "/" ? pathname === "/" : isActivePath(pathname, path);
}
