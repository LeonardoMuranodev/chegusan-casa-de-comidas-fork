import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { twMerge } from "tailwind-merge";

export type EmptyStateVariant = "table" | "panel" | "plain";

interface EmptyStateProps {
  /** Mensaje principal. Se renderiza en un solo nodo. */
  title: string;
  /** Texto secundario opcional. */
  description?: string;
  /** Icono decorativo (se oculta a lectores de pantalla). */
  icon?: LucideIcon;
  /** Acción opcional (botón o link). */
  action?: ReactNode;
  /**
   * Contexto visual:
   * - `table`: dentro de una tabla o card admin, sin fondo propio.
   * - `panel`: bloque autocontenido con fondo suave.
   * - `plain`: texto suelto, sin frame.
   */
  variant?: EmptyStateVariant;
  size?: "md" | "lg";
  className?: string;
}

const variantStyles: Record<
  EmptyStateVariant,
  { container: string; title: string; description: string }
> = {
  table: {
    container: "p-8",
    title: "text-sm font-bold text-cream/40",
    description: "text-sm text-cream/50",
  },
  panel: {
    container: "rounded-28 bg-cream/8 p-10",
    title: "text-sm font-bold text-white/60",
    description: "text-sm text-cream/60",
  },
  plain: {
    container: "",
    title: "text-sm text-cream/60",
    description: "text-sm text-cream/60",
  },
};

/**
 * Estado vacío reutilizable para tablas, paneles y bloques sueltos.
 * Mantiene el mensaje en un único nodo para no romper las aserciones de texto.
 */
export default function EmptyState({
  title,
  description,
  icon: Icon,
  action,
  variant = "table",
  size = "md",
  className,
}: EmptyStateProps) {
  const styles = variantStyles[variant];
  const isLarge = size === "lg";
  const TitleTag = isLarge && description ? "h2" : "p";

  return (
    <div
      role="status"
      className={twMerge(
        "text-center",
        styles.container,
        isLarge && "p-12",
        className,
      )}
    >
      {Icon && (
        <Icon
          aria-hidden="true"
          className={twMerge(
            "mx-auto text-cream/30",
            isLarge ? "mb-3 h-12 w-12" : "mb-2 h-8 w-8",
          )}
        />
      )}

      <TitleTag
        className={twMerge(
          styles.title,
          isLarge && "font-display text-xl font-bold text-cream",
        )}
      >
        {title}
      </TitleTag>

      {description && (
        <p
          className={twMerge(
            "mt-1",
            styles.description,
            isLarge && "mx-auto max-w-md",
          )}
        >
          {description}
        </p>
      )}

      {action && <div className={isLarge ? "pt-3" : "mt-4"}>{action}</div>}
    </div>
  );
}
