import type { OrderDto } from "../../services/orders";
import Card from "../ui/Card";
import OrderRow from "./OrderRow";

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
      ?.map((d) => `${d.product?.name ?? "Producto"} x${d.quantity}`)
      .join(", ") ?? `Pedido #${String(order.id).slice(0, 8).toUpperCase()}`;
  return {
    id: order.id as unknown as number,
    fecha,
    items,
    total: Number(order.total),
    estado: order.currentStatus as
      | "Pendiente"
      | "Confirmado"
      | "Entregado"
      | "Cancelado",
    tipoEntrega: order.paymentMethod ?? "Delivery",
    _rawId: order.id,
  };
}

export default function OrdersTable({ orders }: { orders: OrderDto[] }) {
  if (orders.length === 0) {
    return (
      <div className="mt-6 bg-cream/8 rounded-28 p-10 text-center">
        <p className="text-sm text-white/60">No hay pedidos aún.</p>
      </div>
    );
  }

  return (
    <Card className="mt-6 rounded-28 overflow-hidden p-0" padding="p-0">
      <div className="hidden md:grid grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85">
        <span>Pedido</span>
        <span>Fecha</span>
        <span>Ítems</span>
        <span>Total</span>
        <span>Estado</span>
      </div>
      <div className="divide-y divide-white/10">
        {orders.map((o) => {
          const p = toPedido(o);
          return (
            <OrderRow
              key={o.id}
              pedido={{ ...p, id: p._rawId as unknown as number } as never}
            />
          );
        })}
      </div>
    </Card>
  );
}
