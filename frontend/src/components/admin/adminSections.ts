import type { LucideIcon } from "lucide-react";
import {
  Boxes,
  Carrot,
  ClipboardList,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  MessageSquareWarning,
  Sliders,
  Store,
  Tag,
  Ticket,
  Users,
  Utensils,
} from "lucide-react";

export interface AdminSection {
  to: string;
  label: string;
  end: boolean;
  icon: LucideIcon;
  globalOnly?: boolean;
}

export interface AdminSectionGroup {
  label: string;
  items: AdminSection[];
  globalOnly?: boolean;
}

/**
 * Secciones del panel agrupadas por intención de uso:
 * operación diaria → catálogo → inventario/red → configuración.
 */
export const ADMIN_SECTION_GROUPS: AdminSectionGroup[] = [
  {
    label: "Operación",
    items: [
      { to: "/admin", label: "Dashboard", end: true, icon: LayoutDashboard },
      {
        to: "/admin/pedidos",
        label: "Pedidos",
        end: false,
        icon: ClipboardList,
      },
      {
        to: "/admin/reclamos",
        label: "Reclamos",
        end: false,
        icon: MessageSquareWarning,
      },
    ],
  },
  {
    label: "Catálogo",
    items: [
      { to: "/admin/productos", label: "Productos", end: false, icon: Utensils },
      {
        to: "/admin/categorias",
        label: "Categorías",
        end: false,
        icon: LayoutGrid,
      },
      {
        to: "/admin/ingredientes",
        label: "Ingredientes",
        end: false,
        icon: Carrot,
      },
      { to: "/admin/promociones", label: "Promociones", end: false, icon: Tag },
      { to: "/admin/cupones", label: "Cupones", end: false, icon: Ticket },
    ],
  },
  {
    label: "Inventario y red",
    items: [
      {
        to: "/admin/stock",
        label: "Control de Stock",
        end: false,
        icon: Boxes,
      },
      {
        to: "/admin/sucursales",
        label: "Sucursales",
        end: false,
        icon: Store,
        globalOnly: true,
      },
    ],
  },
  {
    label: "Configuración",
    globalOnly: true,
    items: [
      {
        to: "/admin/estados-pedidos",
        label: "Estados de pedido",
        end: false,
        icon: ListChecks,
      },
      { to: "/admin/usuarios", label: "Usuarios", end: false, icon: Users },
      { to: "/admin/parametros", label: "Parámetros", end: false, icon: Sliders },
    ],
  },
];

/** Lista plana derivada, por compatibilidad con consumidores existentes. */
export const ADMIN_SECTIONS: AdminSection[] = ADMIN_SECTION_GROUPS.flatMap(
  (group) => group.items,
);
