import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { LogOut, User } from "lucide-react";

const USER_MENU_GAP = 4;

/**
 * Avatar del usuario con menú (Ver perfil / Cerrar sesión).
 * Lógica propia con la estética del menú de acciones (portal, teclado, cierre robusto).
 */
export default function UserMenu({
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
  }, [open]);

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
  }, [open]);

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
          <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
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
