import type { PedidoEstado } from "../../types/pedido";
import Badge from "../ui/Badge";

export default function OrderBadge({ estado }: { estado: PedidoEstado }) {
  const variantMap: Record<PedidoEstado, "gray" | "blue" | "emerald" | "rose"> =
    {
      Pendiente: "gray",
      Confirmado: "blue",
      // "En preparación": "sun",
      // "Listo para entregar": "violet",
      // "En camino": "indigo",
      Entregado: "emerald",
      Cancelado: "rose",
    };
  return <Badge variant={variantMap[estado]}>{estado}</Badge>;
}
