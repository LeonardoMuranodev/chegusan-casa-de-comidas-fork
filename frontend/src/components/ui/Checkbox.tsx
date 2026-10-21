import { useId, type ReactNode } from "react";
import { Check } from "lucide-react";
import { twMerge } from "tailwind-merge";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Texto o contenido visible a la derecha de la caja. */
  label?: ReactNode;
  /** Línea secundaria debajo del label. */
  description?: string;
  /** Contenido alineado a la derecha de la fila (badges, contadores, etc.). */
  trailing?: ReactNode;
  disabled?: boolean;
  id?: string;
  name?: string;
  value?: string;
  className?: string;
  "aria-label"?: string;
}

/**
 * Checkbox del sistema: caja custom con el rojo de marca y fila tipo pill
 * cuando recibe contenido. Mantiene un <input type="checkbox"> real oculto
 * para accesibilidad y teclado.
 */
export function Checkbox({
  checked,
  onChange,
  label,
  description,
  trailing,
  disabled = false,
  id,
  name,
  value,
  className,
  "aria-label": ariaLabel,
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hasContent = label != null || description != null || trailing != null;

  const control = (
    <span className="relative inline-flex w-5 h-5 shrink-0">
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        name={name}
        value={value}
        aria-label={ariaLabel}
        className="peer absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className={twMerge(
          "grid place-items-center w-5 h-5 rounded-md border-1.5 transition-colors motion-reduce:transition-none",
          "peer-focus-visible:ring-2 peer-focus-visible:ring-brand/70 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface",
          checked
            ? "bg-brand border-brand"
            : "bg-black border-white/30 group-hover:border-white/50",
          disabled && "opacity-60",
        )}
      >
        <Check
          aria-hidden="true"
          strokeWidth={3}
          className={twMerge(
            "w-3.5 h-3.5 text-white transition-opacity motion-reduce:transition-none",
            checked ? "opacity-100" : "opacity-0",
          )}
        />
      </span>
    </span>
  );

  if (!hasContent) {
    return (
      <label
        htmlFor={inputId}
        className={twMerge(
          "inline-flex",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
          className,
        )}
      >
        {control}
      </label>
    );
  }

  return (
    <label
      htmlFor={inputId}
      className={twMerge(
        "group flex items-center gap-3 bg-black border-1.5 rounded-full px-4 py-2.5 transition-colors motion-reduce:transition-none",
        checked ? "border-brand/60" : "border-white/20",
        disabled
          ? "opacity-60 cursor-not-allowed"
          : "cursor-pointer hover:border-white/35",
        className,
      )}
    >
      {control}
      <span className="min-w-0 flex-1">
        {label != null && (
          <span className="block text-sm font-semibold text-white">
            {label}
          </span>
        )}
        {description && (
          <span className="block text-xs text-white/50">{description}</span>
        )}
      </span>
      {trailing != null && <span className="shrink-0">{trailing}</span>}
    </label>
  );
}

export default Checkbox;
