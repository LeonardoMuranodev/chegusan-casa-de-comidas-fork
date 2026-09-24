import { Link, Outlet } from "react-router-dom";
import { X } from "lucide-react";
import { useEffect } from "react";
import Brand from "../Brand";
import { useAdminMenu } from "../../context/AdminMenuContext";

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/pedidos", label: "Pedidos" },
  { to: "/admin/usuarios", label: "Usuarios" },
  { to: "/admin/roles", label: "Roles" },
  { to: "/admin/promociones", label: "Promociones" },
  { to: "/admin/sucursales", label: "Sucursales" },
  { to: "/admin/categorias", label: "Categorías" },
  { to: "/admin/productos", label: "Productos" },
  { to: "/admin/reclamos", label: "Reclamos" },
];

export default function AdminLayout() {
  const { menuOpen, setMenuOpen } = useAdminMenu();

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, setMenuOpen]);

  return (
    <>
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 py-8 w-full">
          <Outlet />
        </div>
      </main>

      {menuOpen && (
        <>
          <div
            className="hidden md:block fixed inset-0 bg-black/60 z-90"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-0 md:inset-y-0 md:left-auto md:right-0 md:w-[480px] md:max-w-[92vw] bg-surface text-cream border-cream/10 md:border-l z-100 p-5 flex flex-col gap-5 overflow-y-auto overflow-x-hidden animate-slide-in-right">
            <div className="flex justify-between items-center">
              <Brand onClick={() => setMenuOpen(false)} />
              <button
                className="w-10 h-10 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-5">
              {NAV_ITEMS.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                  onClick={() => setMenuOpen(false)}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </aside>
        </>
      )}
    </>
  );
}
