import NotificationBell from "../notifications/NotificationBell";
import { useEffect, useState } from "react";
import Brand from "../Brand";
import { Menu } from "lucide-react";

interface AdminHeaderProps {
  onMenu: () => void;
}

/**
 * Topbar de administración: hamburguesa en mobile y logo siempre
 * centrado. La cuenta y el cierre de sesión viven en el sidebar.
 */
function AdminHeader({ onMenu }: AdminHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      id="adminHeader"
      className={`print:hidden sticky top-0 z-40 transition-colors duration-300 border-b border-cream/13 ${
        scrolled
          ? "bg-surface/85 backdrop-blur-xl"
          : "bg-surface/60 backdrop-blur-xl"
      }`}
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-8 w-full h-18 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          <button
            className="lg:hidden w-11 h-11 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
            onClick={onMenu}
            aria-label="Abrir menú"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="absolute left-1/2 -translate-x-1/2">
          <Brand to="/admin" />
        </div>

        <div className="flex-1 flex justify-end items-center">
          <NotificationBell />
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
