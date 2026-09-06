import type { OrderDto } from "../../services/orders";

type Props = {
  orders: OrderDto[];
  total: number;
};

function formatPrice(n: number) {
  return n.toLocaleString("es-AR");
}

export default function StatsGrid({ orders, total }: Props) {
  const totalPedidos = total;
  const gastoTotal = orders.reduce((sum, o) => sum + Number(o.total), 0);
  const ticketPromedio =
    totalPedidos > 0 ? Math.round(gastoTotal / totalPedidos) : 0;

  const favoritoMap = new Map<string, number>();
  orders.forEach((o) => {
    o.orderDetails?.forEach((d) => {
      const name = d.product?.name ?? "Producto";
      favoritoMap.set(name, (favoritoMap.get(name) ?? 0) + d.quantity);
    });
  });
  let favorito = "—";
  let maxQty = 0;
  favoritoMap.forEach((qty, name) => {
    if (qty > maxQty) {
      maxQty = qty;
      favorito = `${name} (${qty}×)`;
    }
  });

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TOTAL PEDIDOS
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          {totalPedidos}
        </div>
      </div>
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          GASTO TOTAL
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          AR$ {formatPrice(gastoTotal)}
        </div>
      </div>
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TICKET PROMEDIO
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          AR$ {formatPrice(ticketPromedio)}
        </div>
      </div>
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          FAVORITO
        </div>
        <div className="font-body font-bold mt-1 text-white">{favorito}</div>
      </div>
    </div>
  );
}
