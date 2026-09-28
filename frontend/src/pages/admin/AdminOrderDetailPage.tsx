import { useParams } from "react-router-dom";
import OrderBadge from "../../components/pedidos/OrderBadge";
import Breadcrumb from "../../components/ui/Breadcrumb";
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
        <div
          role="status"
          aria-label="Cargando…"
          className="animate-pulse motion-reduce:animate-none space-y-4"
        >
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
        <Breadcrumb items={[{ label: "Pedidos", to: "/admin/pedidos" }]} />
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
      <Breadcrumb
        items={[
          { label: "Pedidos", to: "/admin/pedidos" },
          { label: `Pedido #${shortId}` },
        ]}
      />

      <SectionHeader
        level="h1"
        title={
          <>
            Pedido <span className="font-body tabular-nums">#{shortId}</span>
          </>
        }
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
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Información del pedido
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-white">Fecha</dt>
              <dd className="text-white font-semibold">{fecha}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white">Método de pago</dt>
              <dd className="text-white font-semibold">
                {order.paymentMethod ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white">Sucursal</dt>
              <dd className="text-white font-semibold">
                {(order as unknown as Record<string, unknown>).branch
                  ? (
                      (order as unknown as Record<string, unknown>).branch as {
                        name: string;
                      }
                    ).name
                  : "—"}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Cliente
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-white">Nombre</dt>
              <dd className="text-white font-semibold">
                {(order as unknown as Record<string, unknown>).user
                  ? `${((order as unknown as Record<string, unknown>).user as { first_name: string }).first_name} ${((order as unknown as Record<string, unknown>).user as { last_name: string }).last_name}`
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white">Email</dt>
              <dd className="text-white font-semibold">
                {(order as unknown as Record<string, unknown>).user
                  ? (
                      (order as unknown as Record<string, unknown>).user as {
                        email: string;
                      }
                    ).email
                  : "—"}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card className="rounded-20" padding="p-5">
        <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
          Ítems del pedido
        </h2>
        <ul className="divide-y divide-cream/10">
          {order.orderDetails?.map((detail) => (
            <li
              key={detail.id}
              className="flex justify-between items-center py-3 text-sm"
            >
              <div>
                <span className="text-white font-semibold">
                  {detail.product?.name ?? "Producto"}
                </span>
                <span className="text-white ml-2">x{detail.quantity}</span>
                {detail.observations && (
                  <div className="text-xs text-white mt-0.5">
                    {detail.observations}
                  </div>
                )}
              </div>
              <span className="text-white font-semibold tabular-nums">
                AR$ {formatPrice(Number(detail.unitPrice) * detail.quantity)}
              </span>
            </li>
          ))}
        </ul>
        {Number(order.discount) > 0 && (
          <div className="border-t border-cream/10 mt-3 pt-3 flex justify-between items-center text-sm">
            <span className="text-cream/60">Descuentos</span>
            <span className="font-bold text-emerald-400">
              − AR$ {formatPrice(Number(order.discount))}
            </span>
          </div>
        )}
        <div className="border-t border-cream/10 mt-3 pt-3 flex justify-between items-center">
          <span className="font-display font-semibold text-white">Total</span>
          <span className="font-extrabold text-xl text-white">
            AR$ {formatPrice(order.total)}
          </span>
        </div>
      </Card>

      {order.statusHistories && order.statusHistories.length > 0 && (
        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Historial de estados
          </h2>
          <ol className="space-y-3">
            {order.statusHistories
              .slice()
              .sort(
                (a, b) =>
                  new Date(a.dateTime).getTime() -
                  new Date(b.dateTime).getTime(),
              )
              .map((history) => (
                <li
                  key={history.id}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-white font-semibold">
                    {history.status}
                  </span>
                  <time
                    dateTime={history.dateTime}
                    className="text-white tabular-nums"
                  >
                    {new Date(history.dateTime).toLocaleString("es-AR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </li>
              ))}
          </ol>
        </Card>
      )}
    </>
  );
}
