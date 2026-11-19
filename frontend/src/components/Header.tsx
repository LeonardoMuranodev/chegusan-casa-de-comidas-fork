import NotificationBell from "./notifications/NotificationBell";
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import Brand from "./Brand";
import { User, ShoppingCart, Menu } from "lucide-react";
import { useModal } from "../context/ModalContext";
import UserMenu from "./header/UserMenu";
import MobileMenu from "./header/MobileMenu";
import { NAV_LINKS, isRootActivePath } from "./header/navLinks";

/**
 * Header exclusivo de la tienda (usuarios e invitados).
 * La rama de administración usa su propio AdminHeader.
 */
function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { getTotalItems } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { openLogout } = useModal();
  const totalItems = getTotalItems();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cierra el menú mobile al cambiar de ruta
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const desktopLinks = NAV_LINKS.filter(
    (link) => link.desktop && (!link.auth || isAuthenticated),
  );

  return (
    <>
      <header
        id="siteHeader"
        className={`print:hidden sticky top-0 z-50 transition-colors duration-300 ${
          scrolled
            ? "bg-surface/92 backdrop-blur-xl border-b border-cream/13"
            : "bg-transparent"
        }`}
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-8 h-18 flex items-center justify-between gap-4">
          <Brand />

          <nav
            className="hidden md:flex gap-1 items-center"
            aria-label="Principal"
          >
            {desktopLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`nav-link ${isRootActivePath(location.pathname, link.to) ? "active" : ""}`}
              >
                {link.label}
              </Link>
            ))}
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
            {isAuthenticated && <NotificationBell anchorToParent />}
            {isAuthenticated && (
              <Button
                to="/carrito"
                variant="primary"
                size="md"
                aria-label="Carrito"
                className="relative max-md:w-11 max-md:h-11 max-md:p-0"
              >
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                <span className="hidden md:inline">Carrito</span>
                {totalItems > 0 && (
                  <Badge
                    variant="sun"
                    className="absolute -top-2 -right-2 max-md:-right-1 px-2.5 grid place-items-center text-ink"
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

      {mobileOpen && <MobileMenu onClose={() => setMobileOpen(false)} />}
    </>
  );
}

export default Header;
