import type { PedidoEstado } from "../../types/pedido";
import Badge from "../ui/Badge";

export default function OrderBadge({ estado }: { estado: PedidoEstado }) {
  const variantMap: Record<
    PedidoEstado,
    "gray" | "blue" | "sun" | "violet" | "indigo" | "emerald" | "rose" | "primary"
  > = {
    Pendiente: "gray",
    Confirmado: "blue",
    "En preparación": "sun",
    "Listo para entregar": "violet",
    Despachado: "primary",
    "En camino": "indigo",
    Entregado: "emerald",
    Cancelado: "rose",
  };
  return <Badge variant={variantMap[estado]}>{estado}</Badge>;
}
