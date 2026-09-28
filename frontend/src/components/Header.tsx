import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import Brand from "./Brand";
import { LogOut, User, ShoppingCart, X, Menu } from "lucide-react";
import { useModal } from "../context/ModalContext";

const USER_MENU_GAP = 4;

/**
 * Avatar del usuario con menú (Ver perfil / Cerrar sesión).
 * Lógica propia con la estética del menú de acciones (portal, teclado, cierre robusto).
 */
function UserMenu({
  firstName,
  avatarUrl,
  onLogout,
}: {
  firstName: string;
  avatarUrl?: string | null;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null,
  );
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const label = `Menú de ${firstName}`;

  const closeMenu = (focusButton = false) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  useLayoutEffect(() => {
    if (!open) return;
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(rect.width, 190);
    setCoords({
      top: rect.bottom + USER_MENU_GAP,
      left: rect.right - width,
    });
  }, [open ]);

  useEffect(() => {
    if (!open) return;
    menuRef.current
      ?.querySelector<HTMLElement>("a[href], button:not([disabled])")
      ?.focus();
    const close = () => closeMenu();
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeMenu(true);
      }
    };
    window.addEventListener("resize", close);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open ]);

  const menu =
    open && coords
      ? createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => closeMenu()} />
            <div
              ref={menuRef}
              role="menu"
              aria-label={label}
              className="fixed z-50 bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl min-w-[190px] overflow-y-auto scroll-area overscroll-contain"
              style={{ top: coords.top, left: coords.left }}
            >
              <Link
                to="/perfil"
                role="menuitem"
                onClick={() => closeMenu()}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition-colors motion-reduce:transition-none text-cream/70 hover:bg-cream/5 hover:text-cream"
              >
                <span className="flex items-center gap-2 truncate">
                  <User className="w-4 h-4" aria-hidden="true" />
                  Ver perfil
                </span>
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onLogout();
                  closeMenu();
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition-colors motion-reduce:transition-none text-cream/70 hover:bg-cream/5 hover:text-cream"
              >
                <span className="flex items-center gap-2 truncate">
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Cerrar sesión
                </span>
              </button>
            </div>
          </>,
          document.body,
        )
      : null;

  return (
    <div className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? closeMenu() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        className="h-[42px] w-[42px] rounded-full overflow-hidden border-1.5 border-cream/15 bg-cream/10 text-cream grid place-items-center cursor-pointer transition-colors hover:border-cream/30"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt=""
            className="w-full h-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-display font-extrabold text-lg leading-none uppercase"
          >
            {firstName.charAt(0) || "•"}
          </span>
        )}
      </button>
      {menu}
    </div>
  );
}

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
            className="hidden md:flex gap-1 items-center"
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
            <Link
              to="/nosotros"
              className={`nav-link ${isActive("/nosotros") ? "active" : ""}`}
            >
              Nosotros
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/pedidos"
                  className={`nav-link ${isActive("/pedidos") ? "active" : ""}`}
                >
                  Pedidos
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden md:flex items-center">
                <UserMenu
                  firstName={user.first_name}
                  avatarUrl={user.avatar_url}
                  onLogout={() => openLogout()}
                />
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
                className="relative"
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
              className="md:hidden w-11 h-11 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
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
            className={`md:hidden fixed inset-0 bg-surface text-cream z-100 flex flex-col transition-opacity duration-200 ${closing ? "opacity-0" : "opacity-100"}`}>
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
          <Link
            to="/nosotros"
            className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
            onClick={closeMenu}
          >
            Nosotros
          </Link>
          {isAuthenticated && (
            <>
              <Link
                to="/pedidos"
                className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={closeMenu}
              >
                Pedidos
              </Link>
              <Link
                to="/carrito"
                className="font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors"
                onClick={closeMenu}
              >
                Carrito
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

