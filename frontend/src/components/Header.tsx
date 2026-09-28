import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import Brand from "./Brand";
import { LogOut, User, ShoppingCart, X, Menu } from "lucide-react";
import { useModal } from "../context/ModalContext";

/**
 * Header exclusivo de la tienda (usuarios e invitados).
 * La rama de administración usa su propio AdminHeader.
 */
function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { getTotalItems } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { openLogout } = useModal();
  const totalItems = getTotalItems();

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  // "/" solo coincide exacto (evita que Inicio quede activo en todas las rutas)
  const isRootActive = (path: string) =>
    path === "/" ? location.pathname === "/" : isActive(path);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cierre con animación: primero gira la X y funde el overlay,
  // recién después se desmonta.
  const closeMenu = () => {
    if (!mobileOpen || closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(() => {
      setMobileOpen(false);
      setClosing(false);
    }, 200);
  };

  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  // Cierra el menú mobile al cambiar de ruta
  useEffect(() => {
    setMobileOpen(false);
    setClosing(false);
  }, [location.pathname]);

  // Diálogo mobile: foco inicial, trap de Tab, Escape y scroll-lock.
  useEffect(() => {
    if (!mobileOpen) return;
    overlayRef.current
      ?.querySelector<HTMLElement>("button")
      ?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeMenu();
        return;
      }
      if (e.key !== "Tab") return;
      const root = overlayRef.current;
      if (!root) return;
      const items = [...root.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")].filter(
        (el) => el.tabIndex !== -1,
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileOpen]);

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
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-18 flex items-center justify-between gap-4">
          <Brand />

          <nav
            className="hidden lg:flex gap-1 items-center"
            aria-label="Principal"
          >
            <Link
              to="/"
              className={`nav-link ${isRootActive("/") ? "active" : ""}`}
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
            <Link
              to="/nosotros"
              className={`nav-link ${isActive("/nosotros") ? "active" : ""}`}
            >
              Nosotros
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden lg:flex items-center gap-2 border-1.5 border-ink-light rounded-full pl-4 pr-1.5 py-1.5 bg-white text-ink transition">
                <span
                  className="text-xs font-bold leading-none truncate max-w-20"
                  title={user.first_name}
                >
                  {user.first_name}
                </span>
                <button
                  onClick={() => openLogout()}
                  className="w-11 h-11 rounded-full bg-brand text-white flex items-center justify-center hover:opacity-80 transition cursor-pointer"
                  aria-label="Cerrar sesión"
                >
                  <LogOut className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <Button
                to="/login"
                variant="secondary"
                size="sm"
                className="inline-flex text-[13px] tracking-[0.02em]"
              >
                <User className="w-4 h-4 hidden sm:inline" aria-hidden="true" />
                <span>Ingresar</span>
              </Button>
            )}
            {isAuthenticated && (
              <Button
                to="/carrito"
                variant="primary"
                size="md"
                className="relative h-10"
              >
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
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
            <button
              className="lg:hidden w-11 h-11 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
          <div
            id="mobile-menu"
            ref={overlayRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            className={`lg:hidden fixed inset-0 bg-surface text-cream z-100 flex flex-col transition-opacity duration-200 ${closing ? "opacity-0" : "opacity-100"}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-8 h-18 w-full flex items-center justify-between gap-4 shrink-0">
            <Brand onClick={closeMenu} />
            <button
              className="w-11 h-11 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
              onClick={closeMenu}
              aria-label="Cerrar"
            >
              <X className={`w-5 h-5 ${closing ? "rotate-90 opacity-0 transition-[transform,opacity] motion-reduce:transition-none duration-200" : "animate-menu-icon-in"}`} />
            </button>
          </div>
          <div className="flex flex-col gap-4 px-5 pb-5 pt-6 overflow-y-auto">
          <Link
            to="/"
            className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
            onClick={closeMenu}
          >
            Inicio
          </Link>
          <Link
            to="/catalogo"
            className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
            onClick={closeMenu}
          >
            Menú
          </Link>
          {isAuthenticated && (
            <>
              <Link
                to="/carrito"
                className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={closeMenu}
              >
                Carrito
              </Link>
              <Link
                to="/pedidos"
                className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={closeMenu}
              >
                Pedidos
              </Link>
              <Link
                to="/perfil"
                className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={closeMenu}
              >
                Mi perfil
              </Link>
            </>
          )}
          {isAuthenticated && (
            <Link
              to="/reclamos"
              className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
              onClick={closeMenu}
            >
              Reclamos
            </Link>
          )}
          <Link
            to="/nosotros"
            className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
            onClick={closeMenu}
          >
            Nosotros
          </Link>

          {user ? (
            <button
              className="font-display font-extrabold text-26 uppercase tracking-tight text-left text-brand cursor-pointer"
              onClick={() => {
                closeMenu();
                openLogout();
              }}
            >
              Cerrar sesión
            </button>
          ) : (
            <Link
              to="/login"
              className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
              onClick={closeMenu}
            >
              Ingresar
            </Link>
          )}
          </div>
        </div>
      )}

    </>
  );
}

export default Header;

