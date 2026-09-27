import { useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import OrderBadge from "../../components/pedidos/OrderBadge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import SectionHeader from "../../components/ui/SectionHeader";
import { useOrder } from "../../services/orders";
import { formatPrice } from "../../utils/format";

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, error } = useOrder(id ?? "");

  if (isLoading) {
    return (
      <>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-cream/5 rounded-xl w-48" />
          <div className="h-40 bg-cream/5 rounded-20" />
          <div className="h-60 bg-cream/5 rounded-20" />
        </div>
      </>
    );
  }

  if (error || !order) {
    return (
      <>
        <Button to="/admin/pedidos" variant="link" className="mb-6 uppercase">
          <ArrowLeft className="w-4 h-4" />
          Volver a pedidos
        </Button>
        <Card className="rounded-20 p-8 text-center">
          <p className="text-cream/60">
            {error?.message ?? "Pedido no encontrado."}
          </p>
        </Card>
      </>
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
    <>
      <Button to="/admin/pedidos" variant="link" className="mb-6 uppercase">
        <ArrowLeft className="w-4 h-4" />
        Volver a pedidos
      </Button>

      <SectionHeader
        level="h1"
        title={`Pedido #${shortId}`}
        subtitle="Detalle completo del pedido."
        action={
          <OrderBadge
            estado={
              order.currentStatus as
                | "Pendiente"
                | "Confirmado"
                | "Entregado"
                | "Cancelado"
            }
          />
        }
      />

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
                {(order as unknown as Record<string, unknown>).branch
                  ? (
                      (order as unknown as Record<string, unknown>).branch as {
                        name: string;
                      }
                    ).name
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
                {(order as unknown as Record<string, unknown>).user
                  ? `${((order as unknown as Record<string, unknown>).user as { first_name: string }).first_name} ${((order as unknown as Record<string, unknown>).user as { last_name: string }).last_name}`
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-cream/60">Email</span>
              <span className="text-cream font-bold">
                {(order as unknown as Record<string, unknown>).user
                  ? (
                      (order as unknown as Record<string, unknown>).user as {
                        email: string;
                      }
                    ).email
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
        {Number(order.discount) > 0 && (
          <div className="border-t border-cream/10 mt-3 pt-3 flex justify-between items-center text-sm">
            <span className="text-cream/60">Descuentos</span>
            <span className="font-bold text-emerald-400">
              − AR$ {formatPrice(Number(order.discount))}
            </span>
          </div>
        )}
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
    </>
  );
}
