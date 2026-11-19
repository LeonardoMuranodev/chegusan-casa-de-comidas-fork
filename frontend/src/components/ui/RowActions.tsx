import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { MoreVertical } from "lucide-react";

export interface RowActionItem {
  label: string;
  icon?: React.ReactNode;
  to?: string;
  onClick?: () => void;
  /**
   * Ítem destructivo: se pinta en rojo. En las páginas, el `onClick` debería
   * pasar por `useConfirm().confirmDelete()`.
   */
  danger?: boolean;
  disabled?: boolean;
}

interface RowActionsProps {
  label: string;
  items: RowActionItem[];
}

interface MenuCoords {
  top: number;
  left: number;
  minWidth: number;
}

const MENU_GAP = 4;
const MENU_MAX_HEIGHT = 280;
const MENU_ITEM_HEIGHT = 36;
const MENU_PADDING = 12;

function estimateMenuHeight(itemCount: number) {
  return Math.min(MENU_MAX_HEIGHT, itemCount * MENU_ITEM_HEIGHT + MENU_PADDING);
}

/**
 * Menú kebab por fila con la estética del InputSelect:
 * trigger de 3 puntos, menú por portal (sin recortes),
 * teclado completo y cierre robusto.
 */
export default function RowActions({ label, items }: RowActionsProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = (focusButton = false) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  // Posición junto al trigger, alineada a la derecha.
  // Por portal: ningún ancestro con overflow la recorte.
  const updateCoords = () => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(rect.width, 190);
    const neededHeight = estimateMenuHeight(items.length);
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldOpenUp =
      spaceBelow < neededHeight + MENU_GAP &&
      rect.top > neededHeight + MENU_GAP;
    const rawTop = shouldOpenUp
      ? rect.top - neededHeight - MENU_GAP
      : rect.bottom + MENU_GAP;
    const top = Math.min(
      Math.max(rawTop, MENU_GAP),
      Math.max(window.innerHeight - neededHeight - MENU_GAP, MENU_GAP),
    );
    const left = Math.max(rect.right - width, MENU_GAP);
    setCoords({ top, left, minWidth: width });
  };

  useLayoutEffect(() => {
    if (open) updateCoords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open ]);

  useEffect(() => {
    if (!open) return;
    // Foco inicial en el primer item.
    menuRef.current
      ?.querySelector<HTMLElement>("a[href], button:not([disabled])")
      ?.focus();
    const close = () => closeMenu();
    const onScroll = (e: Event) => {
      // El scroll dentro del propio menú no debe cerrarlo.
      if (menuRef.current?.contains(e.target as Node)) return;
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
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
  }, [open ]);

  // Sin acciones no hay menú: evita el trigger "vacío" que abre una caja sin
  // items (p. ej. la fila del propio usuario administrador).
  if (items.length === 0) return null;

  const menu =
    open && coords
      ? createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => closeMenu()} />
            <div
              ref={menuRef}
              role="menu"
              aria-label={label}
              className="fixed z-50 bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl max-h-70 overflow-y-auto scroll-area overscroll-contain"
              style={{
                top: coords.top,
                left: coords.left,
                minWidth: coords.minWidth,
              }}
            >
              {items.map((item) => {
                const content = (
                  <>
                    <span className="flex items-center gap-2 truncate">
                      {item.icon}
                      {item.label}
                    </span>
                  </>
                );
                const itemClass = `w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition-colors motion-reduce:transition-none ${
                  item.danger
                    ? "text-brand hover:bg-brand/15"
                    : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                }`;
                if (item.to) {
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      role="menuitem"
                      className={itemClass}
                    >
                      {content}
                    </Link>
                  );
                }
                return (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      item.onClick?.();
                      closeMenu();
                    }}
                    className={`${itemClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {content}
                  </button>
                );
              })}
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
        className="w-9 h-9 rounded-full border-1.5 border-cream/15 bg-cream/5 text-cream/70 hover:text-cream hover:bg-cream/10 hover:border-cream/25 grid place-items-center cursor-pointer transition-colors"
      >
        <MoreVertical className="w-5 h-5" aria-hidden="true" />
      </button>
      {menu}
    </div>
  );
}
