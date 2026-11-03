import type { PedidoEstado } from "../../types/pedido";
import Badge from "../ui/Badge";
import { FALLBACK_ORDER_STATUSES, useOrderStatuses } from "../../services/orderStatuses";

type BadgeVariant =
  | "gray"
  | "blue"
  | "sun"
  | "violet"
  | "indigo"
  | "emerald"
  | "rose"
  | "primary";

// Variantes históricas por nombre: son el fallback para estados del sistema
// y para el catálogo por defecto (que no trae color).
const variantMap: Record<string, BadgeVariant> = {
  Pendiente: "gray",
  Confirmado: "blue",
  "En preparación": "sun",
  "Listo para entregar": "violet",
  Despachado: "primary",
  "En camino": "indigo",
  Entregado: "emerald",
  Cancelado: "rose",
};

/**
 * Devuelve el color de texto con mejor contraste para un fondo hex.
 * Solo se usa en estados personalizados: los estados conocidos conservan el
 * color de texto de su variante histórica (ink en fondos claros, blanco en
 * los oscuros).
 */
function readableTextColor(hex: string): string {
  const value = hex.trim().replace("#", "");
  const full =
    value.length === 3 || value.length === 4
      ? value
          .slice(0, 3)
          .split("")
          .map((char) => char + char)
          .join("")
      : value.slice(0, 6);

  if (!/^[0-9a-fA-F]{6}$/.test(full)) return "var(--color-cream)";

  const [r, g, b] = [0, 2, 4].map((index) =>
    parseInt(full.slice(index, index + 2), 16),
  );

  // Luminancia relativa WCAG (sRGB linealizada).
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

  return luminance > 0.18 ? "var(--color-ink)" : "var(--color-cream)";
}

export default function OrderBadge({
  estado,
  className,
}: {
  estado: PedidoEstado;
  className?: string;
}) {
  const { data } = useOrderStatuses();
  const statuses = data ?? FALLBACK_ORDER_STATUSES;
  const status = statuses.find((s) => s.name === estado);
  const knownVariant = variantMap[estado];
  const variant = knownVariant ?? "gray";

  // El catálogo permite colores personalizados (hex del panel admin): cuando
  // el estado trae color propio se pinta con ese; si no, con la variante.
  if (status?.color) {
    return (
      <Badge
        variant={variant}
        className={`border-0 ${className ?? ""}`}
        style={{
          backgroundColor: status.color,
          // Los estados históricos mantienen el texto de su variante; los
          // personalizados calculan el contraste contra su propio color.
          ...(knownVariant ? {} : { color: readableTextColor(status.color) }),
        }}
      >
        {estado}
      </Badge>
    );
  }
  return <Badge variant={variant} className={className}>{estado}</Badge>;
}
