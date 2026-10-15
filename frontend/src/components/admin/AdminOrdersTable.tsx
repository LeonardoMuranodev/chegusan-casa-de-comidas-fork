import { ArrowRight, Eye } from "lucide-react";
import {
  useUpdateOrderStatus,
  type AdminOrderDto,
} from "../../services/orders";
import { useAdvanceTarget } from "../../services/orderStatuses";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import OrderBadge from "../pedidos/OrderBadge";
import RowActions from "../ui/RowActions";
import { formatPrice } from "../../utils/format";

export default function AdminOrdersTable({
  orders,
}: {
  orders: AdminOrderDto[];
}) {
  const { alert } = useModal();
  const updateStatus = useUpdateOrderStatus();
  const advanceTarget = useAdvanceTarget();
  if (orders.length === 0) {
    return (
      <div
        role="status"
        className="p-8 text-center text-cream/40 text-sm font-bold"
      >
        No hay pedidos para mostrar.
      </div>
    );
  }

  return (
    <div role="table" aria-label="Pedidos">
      <div
        role="row"
        className="hidden md:grid grid-cols-[0.9fr_1.2fr_0.9fr_0.8fr_0.7fr_auto_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
      >
        <span role="columnheader">Pedido</span>
        <span role="columnheader">Cliente</span>
        <span role="columnheader">Sucursal</span>
        <span role="columnheader">Fecha</span>
        <span role="columnheader">Total</span>
        <span role="columnheader">Estado</span>
        <span role="columnheader" className="text-right">
          Acciones
        </span>
      </div>
      <div className="divide-y divide-white/10">
        {orders.map((order) => {
          const shortId = String(order.id).slice(0, 8).toUpperCase();
          const fecha = new Date(order.creationDate).toLocaleDateString(
            "es-AR",
            {
              day: "2-digit",
              month: "short",
              year: "numeric",
            },
          );
          const cliente = order.user
            ? `${order.user.first_name} ${order.user.last_name}`
            : "—";
          const sucursal = order.branch?.name ?? "—";
          // Avance lineal según el catálogo (nunca estados de cancelación).
          const nextFlow = advanceTarget(order.currentStatus);

          const handleAdvance = async () => {
            if (!nextFlow || updateStatus.isPending) return;
            try {
              await updateStatus.mutateAsync({ id: order.id, status: nextFlow });
              await alert({
                title: "Estado actualizado",
                message: `El pedido pasó a "${nextFlow}".`,
              });
            } catch (err) {
              await alert({
                title: "No se pudo actualizar el estado",
                message: getErrorMessage(err),
              });
            }
          };

          return (
            <div
              key={order.id}
              role="row"
              className="grid grid-cols-[auto_1fr] md:grid-cols-[0.9fr_1.2fr_0.9fr_0.8fr_0.7fr_auto_auto] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center bg-white/10 backdrop-blur-sm hover:bg-white/15 text-white transition-colors"
            >
              <div
                role="cell"
                className="flex items-center justify-between gap-2 min-w-0 col-span-2 md:col-span-1 max-md:order-1 max-md:col-span-1"
              >
                <span className="font-body font-semibold tabular-nums text-sm">
                  #{shortId}
                </span>
              </div>
              <div
                role="cell"
                className="min-w-0 max-md:order-2 max-md:col-start-1"
              >
                <div className="text-sm font-semibold truncate" title={cliente}>
                  {cliente}
                </div>
                <div
                  className="text-sm text-white font-semibold truncate"
                  title={order.user?.email ?? undefined}
                >
                  {order.user?.email ?? ""}
                </div>
              </div>
              <div
                role="cell"
                className="text-sm text-white font-semibold truncate min-w-0 max-md:order-3 max-md:col-start-1"
                title={sucursal}
              >
                {sucursal}
              </div>
              <div
                role="cell"
                className="text-sm text-white font-semibold whitespace-nowrap truncate min-w-0 max-md:order-4 max-md:col-start-1"
              >
                <time dateTime={order.creationDate}>{fecha}</time>
              </div>
              <div
                role="cell"
                className="font-body font-semibold tabular-nums text-sm min-w-0 max-md:order-5 max-md:col-start-1"
              >
                AR$ {formatPrice(Number(order.total))}
              </div>
              <div
                role="cell"
                className="min-w-0 max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end"
              >
                <OrderBadge estado={order.currentStatus} />
              </div>
              <div
                role="cell"
                className="col-span-2 md:col-span-1 flex items-center justify-end gap-1 min-w-0 max-md:order-6"
              >
                <RowActions
                  label={`Acciones del pedido #${shortId}`}
                  items={[
                    {
                      label: "Ver detalle",
                      icon: <Eye className="w-4 h-4" aria-hidden="true" />,
                      to: `/admin/pedidos/${order.id}`,
                    },
                    ...(nextFlow
                      ? [
                          {
                            label: "Pasar de estado",
                            icon: (
                              <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            ),
                            onClick: handleAdvance,
                            disabled: updateStatus.isPending,
                          },
                        ]
                      : []),
                  ]}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
