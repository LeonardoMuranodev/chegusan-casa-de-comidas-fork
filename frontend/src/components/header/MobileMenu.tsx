import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useModal } from "../../context/ModalContext";
import Brand from "../Brand";
import { NAV_LINKS } from "./navLinks";

const MOBILE_LINK_CLASS =
  "font-display font-extrabold text-26 uppercase tracking-tight cursor-pointer hover:text-brand transition-colors";

/**
 * Menú mobile a pantalla completa (diálogo modal).
 * Incluye cierre con animación, foco inicial, trap de Tab, Escape y scroll-lock.
 */
export default function MobileMenu({ onClose }: { onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const { user, isAuthenticated } = useAuth();
  const { openLogout } = useModal();

  // Cierre con animación: primero gira la X y funde el overlay,
  // recién después se desmonta.
  const closeMenu = () => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(() => {
      onClose();
    }, 200);
  };

  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  // Diálogo mobile: foco inicial, trap de Tab, Escape y scroll-lock.
  useEffect(() => {
    overlayRef.current?.querySelector<HTMLElement>("button")?.focus();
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
      const items = [
        ...root.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        ),
      ].filter((el) => el.tabIndex !== -1);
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
  }, []);

  return (
    <div
      id="mobile-menu"
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Menú"
      className={`md:hidden fixed inset-0 bg-surface text-cream z-100 flex flex-col transition-opacity duration-200 ${closing ? "opacity-0" : "opacity-100"}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-18 w-full flex items-center justify-between gap-4 shrink-0">
        <Brand onClick={closeMenu} />
        <button
          className="w-11 h-11 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream flex items-center justify-center cursor-pointer"
          onClick={closeMenu}
          aria-label="Cerrar"
        >
          <X
            className={`w-5 h-5 ${closing ? "rotate-90 opacity-0 transition-[transform,opacity] motion-reduce:transition-none duration-200" : "animate-menu-icon-in"}`}
          />
        </button>
      </div>
      <div className="flex flex-col gap-4 px-5 pb-5 pt-6 overflow-y-auto scroll-area">
        {NAV_LINKS.filter((link) => !link.auth || isAuthenticated).map(
          (link) => (
            <Link
              key={link.to}
              to={link.to}
              className={MOBILE_LINK_CLASS}
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ),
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
            className={MOBILE_LINK_CLASS}
            onClick={closeMenu}
          >
            Ingresar
          </Link>
        )}
      </div>
    </div>
  );
}
