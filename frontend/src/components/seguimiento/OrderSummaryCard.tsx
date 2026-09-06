import Pill from "../ui/Pill";
import ActionButton from "../ui/ActionButton";
import type { OrderDto } from "../../services/orders";

type Props = {
  order?: OrderDto;
};

function formatPrice(n: number) {
  return Number(n).toLocaleString("es-AR");
}

export default function OrderSummaryCard({ order }: Props) {
  if (!order) {
    return (
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15 p-5">
        <p className="text-sm text-white/60">Cargando resumen...</p>
      </div>
    );
  }

  return (
    <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15 p-5">
      <div className="flex justify-between items-center">
        <span className="font-display font-bold">
          Pedido #{order.id.slice(0, 8).toUpperCase()}
        </span>
        <Pill>{order.currentStatus}</Pill>
      </div>
      <div className="mt-3 grid gap-2 text-sm">
        {order.orderDetails?.map((d) => (
          <div key={d.id} className="flex justify-between">
            <span className="text-white/90">
              {d.product?.name ?? "Producto"} x{d.quantity}
            </span>
            <span className="font-bold text-white">
              AR$ {formatPrice(Number(d.unitPrice) * d.quantity)}
            </span>
          </div>
        ))}
        <div className="border-t border-white/10 pt-3 flex justify-between items-center">
          <span className="font-display font-bold">Total</span>
          <span className="font-extrabold text-xl">
            AR$ {formatPrice(order.total)}
          </span>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <ActionButton to="/pedidos" variant="primary" className="flex-1">
          Ver historial
        </ActionButton>
        <ActionButton to="/catalogo" variant="secondary" className="flex-1">
          Volver al menú
        </ActionButton>
      </div>
    </div>
  );
}
