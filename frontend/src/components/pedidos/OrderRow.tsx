import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Pedido } from "../../types/pedido";
import OrderBadge from "./OrderBadge";
import { formatPrice } from "../../utils/format";

export default function OrderRow({ pedido }: { pedido: Pedido }) {
  return (
    <div className="grid md:grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr] gap-2 px-5 py-4 items-center hover:bg-white/5 text-white">
      <div>
        <div className="font-body font-bold">
          #{String(pedido.id).slice(0, 8).toUpperCase()}
        </div>
        <Link
          to={`/seguimiento/${pedido.id}`}
          className="mt-1 inline-flex items-center gap-1 bg-brand text-white rounded-full px-3 py-1.5 text-xs font-bold hover:bg-brand-hover transition shadow-sm"
        >
          Ver seguimiento
          <ArrowRight className="w-3 h-3" />
        </Link>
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
