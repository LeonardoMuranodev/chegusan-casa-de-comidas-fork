import { useParams, Link } from "react-router-dom";
import { useOrder } from "../../services/orders";
import { ArrowLeft } from "lucide-react";
import OrderBadge from "../../components/pedidos/OrderBadge";
import Card from "../../components/ui/Card";
import { formatPrice } from "../../utils/format";

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, error } = useOrder(id ?? "");

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-cream/5 rounded-xl w-48" />
          <div className="h-40 bg-cream/5 rounded-20" />
          <div className="h-60 bg-cream/5 rounded-20" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-4xl mx-auto">
        <Link
          to="/admin/pedidos"
          className="inline-flex items-center gap-2 text-cream/60 hover:text-cream text-sm font-bold mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a pedidos
        </Link>
        <Card className="rounded-20 p-8 text-center">
          <p className="text-cream/60">
            {error?.message ?? "Pedido no encontrado."}
          </p>
        </Card>
      </div>
    );
  }

  const shortId = order.id.slice(0, 8).toUpperCase();
  const fecha = new Date(order.creationDate).toLocaleString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="max-w-4xl mx-auto">
      <Link
        to="/admin/pedidos"
        className="inline-flex items-center gap-2 text-cream/60 hover:text-cream text-sm font-bold mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver a pedidos
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="font-display font-extrabold text-28 tracking-tight text-cream">
          Pedido #{shortId}
        </h1>
        <OrderBadge
          estado={
            order.currentStatus as
              | "Pendiente"
              | "Confirmado"
              | "En camino"
              | "Entregado"
          }
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-sm text-cream/50 tracking-widest uppercase mb-3">
            Información del pedido
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-cream/60">Fecha</span>
              <span className="text-cream font-bold">{fecha}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-cream/60">Método de pago</span>
              <span className="text-cream font-bold">
                {order.paymentMethod ?? "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-cream/60">Sucursal</span>
              <span className="text-cream font-bold">
                {(order as Record<string, unknown>).branch
                  ? ((order as Record<string, unknown>).branch as { name: string }).name
                  : "—"}
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-sm text-cream/50 tracking-widest uppercase mb-3">
            Cliente
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-cream/60">Nombre</span>
              <span className="text-cream font-bold">
                {(order as Record<string, unknown>).user
                  ? `${((order as Record<string, unknown>).user as { first_name: string }).first_name} ${((order as Record<string, unknown>).user as { last_name: string }).last_name}`
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-cream/60">Email</span>
              <span className="text-cream font-bold">
                {(order as Record<string, unknown>).user
                  ? ((order as Record<string, unknown>).user as { email: string }).email
                  : "—"}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="rounded-20 mt-4" padding="p-5">
        <h2 className="font-display font-bold text-sm text-cream/50 tracking-widest uppercase mb-3">
          Ítems del pedido
        </h2>
        <div className="divide-y divide-cream/10">
          {order.orderDetails?.map((d) => (
            <div
              key={d.id}
              className="flex justify-between items-center py-3 text-sm"
            >
              <div>
                <span className="text-cream font-bold">
                  {d.product?.name ?? "Producto"}
                </span>
                <span className="text-cream/50 ml-2">x{d.quantity}</span>
                {d.observations && (
                  <div className="text-xs text-cream/40 mt-0.5">
                    {d.observations}
                  </div>
                )}
              </div>
              <span className="text-cream font-bold">
                AR$ {formatPrice(Number(d.unitPrice) * d.quantity)}
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-cream/10 mt-3 pt-3 flex justify-between items-center">
          <span className="font-display font-bold text-cream">Total</span>
          <span className="font-extrabold text-xl text-cream">
            AR$ {formatPrice(order.total)}
          </span>
        </div>
      </Card>

      {order.statusHistories && order.statusHistories.length > 0 && (
        <Card className="rounded-20 mt-4" padding="p-5">
          <h2 className="font-display font-bold text-sm text-cream/50 tracking-widest uppercase mb-3">
            Historial de estados
          </h2>
          <div className="space-y-3">
            {order.statusHistories
              .slice()
              .sort(
                (a, b) =>
                  new Date(a.dateTime).getTime() -
                  new Date(b.dateTime).getTime(),
              )
              .map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-cream font-bold">{h.status}</span>
                  <span className="text-cream/50">
                    {new Date(h.dateTime).toLocaleString("es-AR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
          </div>
        </Card>
      )}
    </div>
  );
}
