import { useRef, useState } from "react";
import type { OrderDto } from "../../services/orders";
import { useCancelOrder } from "../../services/orders";
import { getErrorMessage } from "../../services/api";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import Card from "../ui/Card";
import EmptyState from "../ui/EmptyState";
import OrderRow from "./OrderRow";
import { useRepeatOrder } from "../../hooks/useRepeatOrder";
import { cancellationReasonPrompt } from "../../utils/cancellationReason";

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
    estado: order.currentStatus,
    _rawId: order.id,
  };
}

export default function OrdersTable({ orders }: { orders: OrderDto[] }) {
  const repeatOrder = useRepeatOrder();
  const cancelOrder = useCancelOrder();
  const { alert, prompt } = useModal();
  const { confirmAction } = useConfirm();
  const inFlight = useRef(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancel = async (order: OrderDto) => {
    // Guardia síncrona: isPending de react-query recién refleja el click en el
    // siguiente render, así que entre ambos hay una ventana para un segundo
    // envío. El ref se escribe en el acto.
    if (inFlight.current) return;
    inFlight.current = true;
    setCancellingId(order.id);
    const shortId = String(order.id).slice(0, 8).toUpperCase();
    try {
      const ok = await confirmAction({
        title: "Cancelar pedido",
        tone: "danger",
        message: `¿Confirmás cancelar el pedido #${shortId}? Esta acción no se puede deshacer.`,
        confirmLabel: "Sí, cancelar",
        cancelLabel: "Volver",
      });
      if (!ok) return;

      const reason = await prompt(cancellationReasonPrompt(shortId));
      if (reason === null) return;

      await cancelOrder.mutateAsync({ id: order.id, reason });
      await alert({
        title: "Pedido cancelado",
        message: `El pedido #${shortId} se canceló correctamente.`,
      });
    } catch (err) {
      await alert({
        title: "No se pudo cancelar el pedido",
        message: getErrorMessage(err),
      });
    } finally {
      // En todos los caminos, incluido "el usuario cerró el diálogo", se libera
      // la guarda para no dejar la fila bloqueada.
      inFlight.current = false;
      setCancellingId(null);
    }
  };

  if (orders.length === 0) {
    return (
      <EmptyState
        variant="panel"
        title="No hay pedidos aún."
        className="mt-6"
      />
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
                onCancel={handleCancel}
                cancelling={cancellingId === order.id}
              />
            );
          })}
        </div>
      </div>
    </Card>
  );
}
