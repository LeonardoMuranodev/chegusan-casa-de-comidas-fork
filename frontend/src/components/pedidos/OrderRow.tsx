import { ArrowRight } from "lucide-react";
import type { Pedido } from "../../types/pedido";
import OrderBadge from "./OrderBadge";
import Button from "../ui/Button";
import { formatPrice } from "../../utils/format";

export default function OrderRow({ pedido }: { pedido: Pedido }) {
  return (
    <div
      role="row"
      className="grid md:grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr] gap-2 px-5 py-4 items-center hover:bg-white/5 text-white"
    >
      <div role="cell">
        <div className="font-body font-bold">
          #{String(pedido.id).slice(0, 8).toUpperCase()}
        </div>
        <Button
          to={`/seguimiento/${pedido.id}`}
          variant="primary"
          size="sm"
          className="mt-1 px-3 py-1.5 min-h-[44px] text-xs gap-1"
        >
          Ver seguimiento
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </Button>
      </div>
      <div role="cell" className="text-sm">
        <time dateTime={pedido.dateTime} className="font-bold">{pedido.fecha}</time>
        <div className="text-xs text-white/60">
          {pedido.tipoEntrega ?? "Delivery"}
        </div>
      </div>
      <div role="cell" className="text-sm opacity-80 min-w-0 line-clamp-2" title={pedido.items}>{pedido.items}</div>
      <div role="cell" className="font-body font-bold tabular-nums">AR$ {formatPrice(pedido.total)}</div>
      <div role="cell">
        <OrderBadge estado={pedido.estado} />
      </div>
    </div>
  );
}
