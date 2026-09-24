import { ArrowRight } from "lucide-react";
import type { Pedido } from "../../types/pedido";
import OrderBadge from "./OrderBadge";
import Button from "../ui/Button";
import { formatPrice } from "../../utils/format";

export default function OrderRow({ pedido }: { pedido: Pedido }) {
  return (
    <div className="grid md:grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr] gap-2 px-5 py-4 items-center hover:bg-white/5 text-white">
      <div>
        <div className="font-body font-bold">
          #{String(pedido.id).slice(0, 8).toUpperCase()}
        </div>
        <Button
          to={`/seguimiento/${pedido.id}`}
          variant="primary"
          size="sm"
          className="mt-1 px-3 py-1.5 text-xs gap-1"
        >
          Ver seguimiento
          <ArrowRight className="w-3 h-3" />
        </Button>
      </div>
      <div className="text-sm">
        <div className="font-bold">{pedido.fecha}</div>
        <div className="text-xs text-white/60">
          {pedido.tipoEntrega ?? "Delivery"}
        </div>
      </div>
      <div className="text-sm opacity-80">{pedido.items}</div>
      <div className="font-body font-bold">AR$ {formatPrice(pedido.total)}</div>
      <div>
        <OrderBadge estado={pedido.estado} />
      </div>
    </div>
  );
}
