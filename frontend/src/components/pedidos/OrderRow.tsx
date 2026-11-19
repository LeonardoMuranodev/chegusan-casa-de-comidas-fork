import { Eye, Repeat, XCircle } from "lucide-react";
import type { Pedido } from "../../types/pedido";
import type { OrderDto } from "../../services/orders";
import {
  useClientCancellableEstados,
  useTerminalEstados,
} from "../../services/orderStatuses";
import OrderBadge from "./OrderBadge";
import RowActions from "../ui/RowActions";
import { formatCurrency } from "../../utils/format";
import { formatEtaTime } from "../../utils/estimate";

export default function OrderRow({
  pedido,
  order,
  onRepeat,
  onCancel,
  cancelling = false,
}: {
  pedido: Pedido;
  order: OrderDto;
  onRepeat: (order: OrderDto) => void;
  onCancel?: (order: OrderDto) => void;
  cancelling?: boolean;
}) {
  const isClientCancellableEstado = useClientCancellableEstados();
  const isTerminal = useTerminalEstados();
  const canCancel =
    Boolean(onCancel) && isClientCancellableEstado(order.currentStatus);

  return (
    <div
      role="row"
      className="grid md:grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr_auto] gap-2 px-5 py-4 items-center hover:bg-white/5 text-white"
    >
      <div role="cell" className="min-w-0">
        <div className="font-body font-bold">
          #{String(pedido.id).slice(0, 8).toUpperCase()}
        </div>
      </div>
      <div role="cell" className="text-sm min-w-0">
        <time dateTime={pedido.dateTime} className="font-bold">
          {pedido.fecha}
        </time>
      </div>
      <div
        role="cell"
        className="text-sm opacity-80 min-w-0 line-clamp-2"
        title={pedido.items}
      >
        {pedido.items}
      </div>
      <div role="cell" className="font-body font-bold tabular-nums min-w-0">
        {formatCurrency(pedido.total)}
      </div>
      <div role="cell" className="min-w-0">
        <OrderBadge estado={pedido.estado} />
        {order.estimatedDeliveryAt && !isTerminal(order.currentStatus) && (
          <p className="mt-1 text-xs text-white/60 tabular-nums">
            Llega {formatEtaTime(order.estimatedDeliveryAt) ?? "—"}
          </p>
        )}
      </div>
      <div role="cell" className="flex items-center justify-end gap-1 min-w-0">
        <RowActions
          label={`Acciones del pedido #${String(pedido.id).slice(0, 8).toUpperCase()}`}
          items={[
            {
              label: "Ver seguimiento",
              icon: <Eye className="w-4 h-4" aria-hidden="true" />,
              to: `/seguimiento/${pedido.id}`,
            },
            {
              label: "Repetir pedido",
              icon: <Repeat className="w-4 h-4" aria-hidden="true" />,
              onClick: () => onRepeat(order),
            },
            ...(canCancel
              ? [
                  {
                    label: cancelling ? "Cancelando…" : "Cancelar pedido",
                    icon: <XCircle className="w-4 h-4" aria-hidden="true" />,
                    danger: true,
                    disabled: cancelling,
                    onClick: () => onCancel?.(order),
                  },
                ]
              : []),
          ]}
        />
      </div>
    </div>
  );
}
