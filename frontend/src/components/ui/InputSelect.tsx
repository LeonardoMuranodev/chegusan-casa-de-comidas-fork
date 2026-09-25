import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export interface InputSelectOption {
  value: string;
  label: string;
  dotClass?: string;
  node?: React.ReactNode;
}

export interface InputSelectProps {
  label?: string;
  value: string;
  options: InputSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  size?: "sm" | "md";
  error?: string | boolean;
  required?: boolean;
}

interface DropdownCoords {
  top: number;
  left: number;
  width: number;
}

// Altura máxima de la lista (equivale a max-h-60) + margen al borde.
const LIST_MAX_HEIGHT = 240;
const LIST_GAP = 8;

export function InputSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  size = "md",
  error,
  required,
}: InputSelectProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const hasError = !!error;
  const selected = options.find((o) => o.value === value) || null;

  const buttonClass =
    size === "md"
      ? `w-full bg-black border-1.5 rounded-full px-5 py-2.5 flex items-center justify-between gap-3 text-sm text-white outline-none focus:border-brand cursor-pointer transition-colors ${hasError ? "border-brand" : "border-white/20"}`
      : `w-full bg-black border-1.5 rounded-full px-5 py-2.5 flex items-center justify-between gap-3 text-sm text-white outline-none focus:border-brand cursor-pointer transition-colors ${hasError ? "border-brand" : "border-white/20"}`;

  // Calcula la posición fija de la lista a partir del botón.
  // Se renderiza por portal para que ningún ancestro con
  // overflow-hidden la recorte.
  const updateCoords = () => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldOpenUp = spaceBelow < LIST_MAX_HEIGHT + LIST_GAP && rect.top > LIST_MAX_HEIGHT + LIST_GAP;
    setCoords({
      top: shouldOpenUp
        ? Math.max(LIST_GAP, rect.top - Math.min(LIST_MAX_HEIGHT, options.length * 40 + 12) - LIST_GAP)
        : rect.bottom + LIST_GAP,
      left: size === "sm" ? rect.right - Math.max(rect.width, 160) : rect.left,
      width: Math.max(rect.width, 160),
    });
  };

  useLayoutEffect(() => {
    if (open) updateCoords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onScroll = (e: Event) => {
      // El scroll dentro de la propia lista no debe cerrarla.
      if (listRef.current?.contains(e.target as Node)) return;
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("resize", close);
    // La lista es fixed: ante scroll de la página se cierra.
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open ]);

  const dropdown =
    open && coords
      ? createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <div
              ref={listRef}
              role="listbox"
              className="fixed z-50 bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl max-h-60 overflow-y-auto scroll-area"
              style={{ top: coords.top, left: coords.left, width: coords.width }}
            >
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value || "__all"}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                      isSelected
                        ? "bg-brand/15 text-brand"
                        : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {opt.node ? opt.node : opt.label}
                    </span>
                    {isSelected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>,
          document.body,
        )
      : null;

  const trigger = (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={buttonClass}
      >
        <span className="flex items-center gap-2 font-bold whitespace-nowrap truncate min-w-0 flex-1">
          {selected ? (
            <>
              {selected.node ? (
                selected.node
              ) : (
                <span className="truncate">{selected.label}</span>
              )}
            </>
          ) : (
            <span className="text-white/40 truncate">
              {placeholder || "Seleccionar"}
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
      <div className="grid gap-1.5">
        <span className="text-xs font-bold tracking-widest opacity-60">
          {cleanLabel}
          {showStar ? " *" : ""}
        </span>
        {trigger}
        {typeof error === "string" && error && (
          <span className="text-xs text-brand font-bold">{error}</span>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      {trigger}
      {typeof error === "string" && error && (
        <span className="text-xs text-brand font-bold">{error}</span>
      )}
    </div>
  );
}
