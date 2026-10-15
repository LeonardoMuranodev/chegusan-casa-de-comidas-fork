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

export default function OrderBadge({ estado }: { estado: PedidoEstado }) {
  const { data } = useOrderStatuses();
  const statuses = data ?? FALLBACK_ORDER_STATUSES;
  const status = statuses.find((s) => s.name === estado);
  const variant = variantMap[estado] ?? "gray";

  // El catálogo permite colores personalizados (hex del panel admin): cuando
  // el estado trae color propio se pinta con ese; si no, con la variante.
  if (status?.color) {
    return (
      <Badge
        variant={variant}
        className="border-0"
        style={{ backgroundColor: status.color, color: "#fff" }}
      >
        {estado}
      </Badge>
    );
  }
  return <Badge variant={variant}>{estado}</Badge>;
}
