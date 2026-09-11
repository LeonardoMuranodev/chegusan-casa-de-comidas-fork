import type { PedidoEstado } from "../../types/pedido";

import Pill from "../ui/Pill";

export default function OrderBadge({ estado }: { estado: PedidoEstado }) {
  const variantMap: Record<PedidoEstado, "sun" | "cyan" | "brand" | "emerald"> =
    {
      Pendiente: "sun",
      Confirmado: "cyan",
      "En camino": "brand",
      Entregado: "emerald",
    };
  return (
    <Pill variant={variantMap[estado]} size="md">
      {estado}
    </Pill>
  );
}
