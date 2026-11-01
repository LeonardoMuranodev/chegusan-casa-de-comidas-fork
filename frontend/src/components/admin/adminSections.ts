import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  MessageSquareWarning,
  Store,
  Tag,
  Users,
  Utensils,
  Boxes,
  Sliders,
} from "lucide-react";

export interface AdminSection {
  to: string;
  label: string;
  end: boolean;
  icon: LucideIcon;
}

export const ADMIN_SECTIONS: AdminSection[] = [
  { to: "/admin", label: "Dashboard", end: true, icon: LayoutDashboard },
  { to: "/admin/pedidos", label: "Pedidos", end: false, icon: ClipboardList },
  {
    to: "/admin/estados-pedidos",
    label: "Estados de pedido",
    end: false,
    icon: ListChecks,
  },
  { to: "/admin/sucursales", label: "Sucursales", end: false, icon: Store },
  {
    to: "/admin/categorias",
    label: "Categorías",
    end: false,
    icon: LayoutGrid,
  },
  { to: "/admin/productos", label: "Productos", end: false, icon: Utensils },
  { to: "/admin/stock", label: "Control de Stock", end: false, icon: Boxes },
  {
    to: "/admin/promociones",
    label: "Promociones",
    end: false,
    icon: Tag,
  },
  { to: "/admin/usuarios", label: "Usuarios", end: false, icon: Users },
  {
    to: "/admin/reclamos",
    label: "Reclamos",
    end: false,
    icon: MessageSquareWarning,
  },
  {
    to: "/admin/parametros",
    label: "Parámetros",
    end: false,
    icon: Sliders,
  },
];
