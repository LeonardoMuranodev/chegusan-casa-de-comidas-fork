import { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useModal } from "../../context/ModalContext";
import { useScrollLock } from "../../hooks/useScrollLock";
import { ADMIN_SECTION_GROUPS } from "./adminSections";

interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Sidebar fija de administración (estilo Central Hub):
 * visible siempre en desktop, drawer con overlay en mobile.
 */
function AdminSidebar({ open, onClose }: AdminSidebarProps) {
  const location = useLocation();
  const { user } = useAuth();
  const { openLogout } = useModal();

  const isRegionalAdmin = user?.rol === "administrador regional";
  const allowedPaths = new Set([
    "/admin",
    "/admin/pedidos",
    "/admin/sucursales",
    "/admin/stock",
    "/admin/usuarios",
    "/admin/reclamos",
    "/admin/promociones",
  ]);

  const visibleGroups = isRegionalAdmin
    ? ADMIN_SECTION_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => allowedPaths.has(item.to)),
      })).filter((group) => group.items.length > 0)
    : ADMIN_SECTION_GROUPS;

  // Cierra el drawer al navegar o con Escape
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Drawer mobile: bloquea el scroll del fondo mientras está abierto.
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <>
      <aside
        id="adminSidebar"
        aria-label="Administración"
        className={`print:hidden fixed inset-y-0 left-0 w-60 bg-surface border-r border-cream/13 z-50 p-6 flex flex-col gap-10 transform transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/*
          Misma caja que el logo del topbar (`w-10 h-10`, centrado en su
          h-18): con `-mt-2` se compensa el `p-6` del aside para que el
          título quede a la misma altura que "Che, Gusán!".
        */}
        <div className="-mt-2 flex h-10 items-center justify-center">
          <p className="font-display font-extrabold text-xl tracking-tight text-cream leading-tight text-center">
            Panel Central
          </p>
        </div>

        <nav
          className="flex-1 flex flex-col gap-4 overflow-y-auto scroll-area"
          aria-label="Secciones"
        >
          {visibleGroups.map((group, index) => (
            <div
              key={group.label}
              role="group"
              aria-labelledby={`admin-group-${index}`}
              className="flex flex-col gap-2"
            >
              <p
                id={`admin-group-${index}`}
                className="px-4 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-cream/35"
              >
                {group.label}
              </p>
              {group.items.map(({ to, label, end, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2 rounded-xl text-[13px] tracking-[0.02em] font-bold transition-colors motion-reduce:transition-none duration-200 ${
                      isActive
                        ? "bg-brand text-white shadow-[2px_2px_0px_rgba(0,0,0,0.5)]"
                        : "text-cream/60 hover:text-cream hover:bg-cream/6"
                    }`
                  }
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="pt-4 border-t border-cream/13">
          <button
            onClick={() => openLogout()}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-xl text-[13px] tracking-[0.02em] font-bold text-brand hover:bg-cream/6 transition-all duration-200 cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 bg-black/60 z-40 lg:hidden cursor-default"
          onClick={onClose}
        />
      )}
    </>
  );
}

export default AdminSidebar;
