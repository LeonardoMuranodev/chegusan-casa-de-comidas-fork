import type { OrderDto } from "../../services/orders";
import Card from "../ui/Card";
import OrderRow from "./OrderRow";
import { useRepeatOrder } from "../../hooks/useRepeatOrder";

function toPedido(order: OrderDto) {
  const fecha = new Date(order.creationDate).toLocaleString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const items =
    order.orderDetails
      ?.map(
        (detail) => `${detail.product?.name ?? "Producto"} x${detail.quantity}`,
      )
      .join(", ") ?? `Pedido #${String(order.id).slice(0, 8).toUpperCase()}`;
  return {
    id: order.id as unknown as number,
    fecha,
    dateTime: order.creationDate,
    items,
    total: Number(order.total),
    estado: order.currentStatus as
      | "Pendiente"
      | "Confirmado"
      | "Entregado"
      | "Cancelado",
    _rawId: order.id,
  };
}

export default function OrdersTable({ orders }: { orders: OrderDto[] }) {
  const repeatOrder = useRepeatOrder();

  if (orders.length === 0) {
    return (
      <div
        role="status"
        className="mt-6 bg-cream/8 rounded-28 p-10 text-center"
      >
        <p className="text-sm text-white/60">No hay pedidos aún.</p>
      </div>
    );
  }

  return (
    <Card className="mt-6 rounded-28 overflow-hidden p-0" padding="p-0">
      <div role="table" aria-label="Mis pedidos">
        <div
          role="row"
          className="hidden md:grid grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85"
        >
          <span role="columnheader">Pedido</span>
          <span role="columnheader">Fecha</span>
          <span role="columnheader">Ítems</span>
          <span role="columnheader">Total</span>
          <span role="columnheader">Estado</span>
          <span role="columnheader" className="text-right">
            Acciones
          </span>
        </div>
        <div className="divide-y divide-white/10">
          {orders.map((order) => {
            const pedido = toPedido(order);
            return (
              <OrderRow
                key={order.id}
                pedido={
                  { ...pedido, id: pedido._rawId as unknown as number } as never
                }
                order={order}
                onRepeat={repeatOrder}
              />
            );
          })}
        </div>
      </div>
    </Card>
  );
}
