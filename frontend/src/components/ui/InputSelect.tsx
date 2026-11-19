import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import FieldError from "./FieldError";

export interface InputSelectOption {
  value: string;
  label: string;
  dotClass?: string;
  /** Color exacto del catálogo (hex): tiene prioridad sobre dotClass. */
  dotStyle?: React.CSSProperties;
  node?: React.ReactNode;
}

export interface InputSelectProps {
  label?: string;
  value: string;
  options: InputSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  size?: "sm" | "md" | "xs";
  error?: string | boolean;
  required?: boolean;
  className?: string;
  containerClassName?: string;
  "aria-label"?: string;
}

interface DropdownCoords {
  top: number;
  left: number;
  width: number;
}

// Altura máxima de la lista (equivale a max-h-60) + margen al borde.
const LIST_MAX_HEIGHT = 240;
const LIST_GAP = 4;

export function InputSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  size = "md",
  error,
  required,
  className,
  containerClassName,
  "aria-label": ariaLabel,
}: InputSelectProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hasError = !!error;
  const errorMessage = typeof error === "string" ? error : undefined;
  const errorId = useId();
  const listboxId = useId();
  // El label visible es un span sin asociar: se usa como nombre accesible.
  // Si hay label visible, no se fuerza aria-label para que el nombre
  // accesible del botón incluya el valor seleccionado (contenido).
  const accessibleName =
    ariaLabel ?? (label ? undefined : (placeholder ?? "Seleccionar…"));
  const selected = options.find((option) => option.value === value) || null;

  const buttonClass =
    size === "xs"
      ? `w-full min-w-0 bg-white/10 border-1.5 rounded-full px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold text-cream border-cream/15 focus:border-brand cursor-pointer transition-colors ${className || ""}`
      : `w-full min-w-0 bg-black border-1.5 rounded-full px-5 py-2.5 flex items-center justify-between gap-3 text-sm text-white focus:border-brand cursor-pointer transition-colors ${hasError ? "border-brand" : "border-white/20"} ${className || ""}`;

  const openList = () => {
    const selectedIndex = options.findIndex((option) => option.value === value);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const closeList = (focusButton = false) => {
    setOpen(false);
    setActiveIndex(-1);
    if (focusButton) buttonRef.current?.focus();
  };

  const confirmOption = (index: number) => {
    const opt = options[index];
    if (!opt) return;
    onChange(opt.value);
    closeList();
  };
  // Se renderiza por portal para que ningún ancestro con
  // overflow-hidden la recorte.
  const updateCoords = () => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    // Altura real del menú: las opciones xs son compactas (~24px) y las
    // normales ~40px. Usar un valor fijo desfasa la apertura hacia arriba.
    const itemHeight = size === "xs" ? 24 : 40;
    const neededHeight = Math.min(LIST_MAX_HEIGHT, options.length * itemHeight + 12);
    const shouldOpenUp =
      spaceBelow < neededHeight + LIST_GAP &&
      rect.top > neededHeight + LIST_GAP;
    const width = Math.min(
      Math.max(rect.width, 160),
      Math.max(160, window.innerWidth - LIST_GAP * 2),
    );
    const maxLeft = Math.max(LIST_GAP, window.innerWidth - width - LIST_GAP);

    setCoords({
      top: shouldOpenUp
        ? Math.max(LIST_GAP, rect.top - neededHeight - LIST_GAP)
        : rect.bottom + LIST_GAP,
      left:
        size === "sm"
          ? Math.min(Math.max(rect.right - width, LIST_GAP), maxLeft)
          : Math.min(Math.max(rect.left, LIST_GAP), maxLeft),
      width,
    });
  };

  useLayoutEffect(() => {
    if (open) updateCoords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => closeList();
    const onScroll = (event: Event) => {
      // El scroll dentro de la propia lista no debe cerrarla.
      if (listRef.current?.contains(event.target as Node)) return;
      close();
    };
    window.addEventListener("resize", close);
    // La lista es fixed: ante scroll de la página se cierra.
    // El teclado (incluido Escape) se maneja en el botón.
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  const onButtonKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      setActiveIndex((prevIndex) => {
        const next =
          event.key === "ArrowDown"
            ? Math.min(prevIndex + 1, options.length - 1)
            : Math.max(prevIndex - 1, 0);
        optionRefs.current[next]?.scrollIntoView({ block: "nearest" });
        return next;
      });
      return;
    }
    if (!open) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openList();
      }
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      optionRefs.current[0]?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(options.length - 1);
      optionRefs.current[options.length - 1]?.scrollIntoView({
        block: "nearest",
      });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      confirmOption(activeIndex >= 0 ? activeIndex : 0);
    } else if (event.key === "Escape" || event.key === "Tab") {
      closeList(event.key === "Escape");
    }
  };

  const activeOptionId =
    open && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined;

  const dropdown =
    open && coords
      ? createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => closeList()} />
            <div
              ref={listRef}
              role="listbox"
              id={listboxId}
              aria-label={label ?? placeholder ?? "Opciones"}
              className={`fixed z-50 bg-surface border border-cream/13 shadow-2xl max-h-60 overflow-y-auto scroll-area overscroll-contain ${size === "xs" ? "rounded-xl p-1" : "rounded-2xl p-1.5"}`}
              style={{
                top: coords.top,
                left: coords.left,
                width: coords.width,
              }}
            >
              {options.map((opt, index) => {
                const isSelected = opt.value === value;
                const isActive = index === activeIndex;
                return (
                  <button
                    key={opt.value || "__all"}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    type="button"
                    role="option"
                    id={`${listboxId}-opt-${index}`}
                    aria-selected={isSelected}
                    onClick={() => confirmOption(index)}
                    onMouseMove={() => {
                      if (activeIndex !== index) setActiveIndex(index);
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl font-bold cursor-pointer transition ${
                      size === "xs" ? "px-2 py-1 text-xs" : "px-3 py-2 text-sm"
                    } ${
                      isSelected
                        ? size === "xs"
                          ? "bg-cream/10 text-cream"
                          : "bg-brand/15 text-brand"
                        : isActive
                          ? "bg-cream/10 text-cream"
                          : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {(opt.dotClass || opt.dotStyle) && (
                        <span
                          aria-hidden="true"
                          className={`w-2 h-2 rounded-full shrink-0 ${opt.dotStyle ? "" : opt.dotClass ?? ""}`}
                          style={opt.dotStyle}
                        />
                      )}
                      {opt.node ? opt.node : opt.label}
                    </span>
                    {isSelected && (
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </>,
          document.body,
        )
      : null;

  const trigger = (
    <div className="relative min-w-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={onButtonKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        aria-label={accessibleName}
        aria-invalid={hasError || undefined}
        aria-describedby={errorMessage ? errorId : undefined}
        className={buttonClass}
      >
        <span className="flex items-center gap-2 font-bold truncate min-w-0 flex-1">
          {selected ? (
            <>
              {(selected.dotClass || selected.dotStyle) && (
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 ${selected.dotStyle ? "" : selected.dotClass ?? ""}`}
                  style={selected.dotStyle}
                />
              )}
              {selected.node ? (
                selected.node
              ) : (
                <span className="truncate">{selected.label}</span>
              )}
            </>
          ) : (
            <span className="text-white/40 truncate">
              {placeholder || "Seleccionar…"}
            </span>
          )}
        </span>
        <ChevronDown
          className={`shrink-0 w-4 h-4 text-white/40 transition-transform ml-2 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {dropdown}
    </div>
  );

  if (label) {
    const showStar = required || label.trim().endsWith("*");
    const cleanLabel = label.trim().replace(/\s*\*$/, "");
    return (
      <div className={`grid gap-1.5 ${containerClassName || ""}`}>
        <span className="text-xs font-bold tracking-widest text-white/70">
          {cleanLabel}
          {showStar ? " *" : ""}
        </span>
        {trigger}
        <FieldError message={errorMessage} id={errorId} />
      </div>
    );
  }

  return (
    <div className={`grid gap-1.5 ${containerClassName || ""}`}>
      {trigger}
      <FieldError message={errorMessage} id={errorId} />
    </div>
  );
}
