import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Tag,
  Store,
  LayoutGrid,
  Utensils,
  ShoppingCart,
  ChevronLeft,
  MessageSquareWarning,
} from "lucide-react";
import { useState } from "react";

const NAV_ITEMS = [
  { to: "/admin", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/admin/pedidos", icon: ShoppingCart, label: "Pedidos" },
  { to: "/admin/usuarios", icon: Users, label: "Usuarios" },
  { to: "/admin/roles", icon: ShieldCheck, label: "Roles" },
  { to: "/admin/promociones", icon: Tag, label: "Promociones" },
  { to: "/admin/sucursales", icon: Store, label: "Sucursales" },
  { to: "/admin/categorias", icon: LayoutGrid, label: "Categorías" },
  { to: "/admin/productos", icon: Utensils, label: "Productos" },
  { to: "/admin/reclamos", icon: MessageSquareWarning, label: "Reclamos" },
];

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-[calc(100dvh-4.5rem)]">
      <aside
        className={`hidden md:flex flex-col border-r border-cream/10 bg-surface/50 backdrop-blur-sm transition-all duration-300 ${
          collapsed ? "w-16" : "w-56"
        }`}
      >
        <div className="flex items-center justify-between px-3 py-4 border-b border-cream/10">
          {!collapsed && (
            <span className="text-xs font-bold tracking-widest uppercase text-cream/50">
              Panel
            </span>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:text-cream hover:bg-cream/10 transition cursor-pointer"
            aria-label={collapsed ? "Expandir" : "Colapsar"}
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <nav className="flex flex-col gap-1 p-2 flex-1">
          {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                  isActive
                    ? "bg-brand/15 text-brand border border-brand/25"
                    : "text-cream/60 hover:text-cream hover:bg-cream/5"
                }`
              }
            >
              <Icon className="w-4.5 h-4.5 shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 min-w-0">
        <div className="md:hidden flex gap-1 p-2 border-b border-cream/10 bg-surface/50 overflow-x-auto">
          {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-brand/15 text-brand border border-brand/25"
                    : "text-cream/60 hover:text-cream hover:bg-cream/5"
                }`
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </NavLink>
          ))}
        </div>

        <div className="p-4 md:p-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
