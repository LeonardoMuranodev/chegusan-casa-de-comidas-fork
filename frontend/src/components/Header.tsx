import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import Brand from "./Brand";
import { LogOut, User, ShoppingCart, X, Menu } from "lucide-react";
import { useModal } from "../context/ModalContext";
import { useAdminMenu } from "../context/AdminMenuContext";

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { getTotalItems } = useCart();
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.rol === "administrador";
  const { openLogout } = useModal();
  const { setMenuOpen } = useAdminMenu();
  const isAdminSection = location.pathname.startsWith("/admin");
  const totalItems = getTotalItems();

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        id="siteHeader"
        className={`sticky top-0 z-50 transition-colors duration-300 ${
          scrolled
            ? "bg-surface/92 backdrop-blur-xl border-b border-cream/13"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 h-18 flex items-center justify-between gap-4">
          <Brand />

          <nav
            className="hidden lg:flex gap-1 items-center"
            aria-label="Principal"
          >
            <Link
              to="/"
              className={`nav-link ${isActive("/") ? "active" : ""}`}
            >
              Inicio
            </Link>
            <Link
              to="/catalogo"
              className={`nav-link ${isActive("/catalogo") ? "active" : ""}`}
            >
              Menú
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/pedidos"
                  className={`nav-link ${isActive("/pedidos") ? "active" : ""}`}
                >
                  Pedidos
                </Link>
                <Link
                  to="/perfil"
                  className={`nav-link ${isActive("/perfil") ? "active" : ""}`}
                >
                  Mi perfil
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className={`nav-link ${isActive("/admin") ? "active" : ""}`}
              >
                Dashboard
              </Link>
            )}
            <Link
              to="/nosotros"
              className={`nav-link ${isActive("/nosotros") ? "active" : ""}`}
            >
              Nosotros
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden lg:flex items-center gap-2 border-1.5 border-ink-light rounded-full px-3 py-1 bg-white text-ink transition">
                <span className="text-xs font-bold leading-none truncate max-w-20">
                  {user.first_name}
                </span>
                <button
                  onClick={() => openLogout()}
                  className="w-7 h-7 rounded-full bg-brand text-white flex items-center justify-center hover:opacity-80 transition cursor-pointer"
                  aria-label="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Button
                to="/login"
                variant="secondary"
                size="sm"
                className="hidden lg:inline-flex text-[13px] tracking-[0.02em]"
              >
                <User className="w-4 h-4" />
                Ingresar
              </Button>
            )}
            {isAuthenticated && (
              <Button
                to="/carrito"
                variant="primary"
                size="md"
                className="relative h-10"
              >
                <ShoppingCart className="w-4 h-4" />
                Carrito
                {totalItems > 0 && (
                  <Badge
                    variant="sun"
                    className="absolute -top-2 -right-2 px-2.5 grid place-items-center text-ink"
                  >
                    {totalItems}
                  </Badge>
                )}
              </Button>
            )}
            {isAdminSection && (
              <button
                className="w-10 h-10 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
                onClick={() => setMenuOpen(true)}
                aria-label="Menú admin"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="4" width="7" height="7" rx="1.3" />
                  <rect x="13" y="4" width="7" height="7" rx="1.3" />
                  <rect x="4" y="13" width="7" height="7" rx="1.3" />
                  <rect x="13" y="13" width="7" height="7" rx="1.3" />
                </svg>
              </button>
            )}
            <button
              className="lg:hidden w-10 h-10 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menú"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
          <div className="lg:hidden fixed inset-0 bg-surface text-cream z-100 p-5 flex flex-col gap-5 overflow-y-auto animate-slide-in-right">
          <div className="flex justify-between items-center">
            <Brand onClick={() => setMobileOpen(false)} />
            <button
              className="w-10 h-10 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <Link
            to="/"
            className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            Inicio
          </Link>
          <Link
            to="/catalogo"
            className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            Menú
          </Link>
          {isAuthenticated && (
            <>
              <Link
                to="/carrito"
                className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                Carrito
              </Link>
              <Link
                to="/pedidos"
                className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                Pedidos
              </Link>
              <Link
                to="/perfil"
                className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                Mi perfil
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                  onClick={() => setMobileOpen(false)}
                >
                  Dashboard
                </Link>
              )}
            </>
          )}
          <Link
            to="/nosotros"
            className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            Nosotros
          </Link>

          {user ? (
            <button
              className="font-display font-extrabold text-34 uppercase tracking-tight text-left text-brand cursor-pointer"
              onClick={() => {
                setMobileOpen(false);
                openLogout();
              }}
            >
              Cerrar sesión
            </button>
          ) : (
            <Link
              to="/login"
              className="font-display font-extrabold text-34 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
              onClick={() => setMobileOpen(false)}
            >
              Ingresar
            </Link>
          )}
        </div>
      )}

    </>
  );
}

export default Header;
