import { useRef, useState } from "react";
import { useParams } from "react-router-dom";
import OrderBadge from "../../components/pedidos/OrderBadge";
import AppliedPromotionsList from "../../components/pedidos/AppliedPromotionsList";
import CustomizationList from "../../components/pedidos/CustomizationList";
import Breadcrumb from "../../components/ui/Breadcrumb";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import { getErrorMessage } from "../../services/api";
import { Printer } from "lucide-react";
import {
  useOrder,
  useUpdateOrderStatus,
} from "../../services/orders";
import {
  isCancellationEstado,
  useTransitionsMap,
} from "../../services/orderStatuses";
import type { PedidoEstado } from "../../types/pedido";
import { formatCurrency } from "../../utils/format";
import { cancellationReasonPrompt } from "../../utils/cancellationReason";

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, error } = useOrder(id ?? "");
  const { alert, prompt } = useModal();
  const { confirmAction } = useConfirm();
  const updateStatus = useUpdateOrderStatus();
  const transitionsMap = useTransitionsMap();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);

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

  const nextStates: PedidoEstado[] = transitionsMap.get(order.currentStatus) ?? [];

  const etaLabel = order.estimatedDeliveryAt
    ? new Date(order.estimatedDeliveryAt).toLocaleString("es-AR", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const handleTransition = async (next: PedidoEstado) => {
    // Guardia sincrona: `isPending` de react-query recien refleja el click en el
    // siguiente render, asi que entre ambos hay una ventana para un segundo envio. Un
    // ref se escribe en el acto y cierra el hueco.
    if (inFlight.current) return;

    // El ref se levanta ANTES del confirm. Si se levantara despues, un segundo clic
    // mientras el dialogo esta abierto pasaria la guarda, abriria un segundo dialogo
    // encima y su `resolve` reemplazaria al del primero: el `await confirm` original
    // nunca se resolveria y el dialogo quedaria colgado con la accion ya ejecutada.
    inFlight.current = true;
    setBusy(true);
    try {
      let reason: string | undefined;
      if (isCancellationEstado(next)) {
        const ok = await confirmAction({
          title: "Cancelar pedido",
          tone: "danger",
          message: `¿Confirmás cancelar el pedido #${shortId}? Esta acción no se puede deshacer.`,
          confirmLabel: "Sí, cancelar",
          cancelLabel: "Volver",
        });
        if (!ok) return;

        const prompted = await prompt(cancellationReasonPrompt(shortId));
        if (prompted === null) return;
        reason = prompted;
      }

      await updateStatus.mutateAsync({
        id: order.id,
        status: next,
        ...(reason ? { reason } : {}),
      });
      await alert({
        title: "Estado actualizado",
        message: `El pedido pasó a "${next}".`,
      });
    } catch (err) {
      await alert({
        title: "No se pudo actualizar el estado",
        message: getErrorMessage(err),
      });
    } finally {
      // En todos los caminos, incluido "el usuario cerro el dialogo": si la guarda
      // quedara levantada, el pedido quedaria congelado sin transicion posible.
      inFlight.current = false;
      setBusy(false);
    }
  };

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
          <div className="flex flex-wrap items-center gap-2">
            <OrderBadge estado={order.currentStatus} />
            <Button
              to={`/admin/pedidos/${order.id}/ticket`}
              variant="secondary"
              size="sm"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Imprimir ticket
            </Button>
          </div>
        }
      />

      <Card className="rounded-20" padding="p-5">
        <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
          Gestión de estado
        </h2>
        {nextStates.length === 0 ? (
          <p className="text-sm text-cream/60">
            Este pedido está en estado terminal: no admite más transiciones.
          </p>
        ) : (
          <>
            <p className="text-sm text-cream/60 mb-4">
              Desde <strong className="text-cream">{order.currentStatus}</strong> podés
              pasar a:
            </p>
            <div className="flex flex-wrap gap-2">
              {nextStates.map((next) => (
                <Button
                  key={next}
                  onClick={() => handleTransition(next)}
                  disabled={busy || updateStatus.isPending}
                  variant={isCancellationEstado(next) ? "secondary" : "primary"}
                  size="sm"
                >
                  {isCancellationEstado(next)
                    ? "Cancelar pedido"
                    : `Marcar ${next}`}
                </Button>
              ))}
            </div>
          </>
        )}
      </Card>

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

      {isCancellationEstado(order.currentStatus) && (
        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Motivo de cancelación
          </h2>
          <p className="text-sm text-white font-semibold whitespace-pre-line">
            {order.cancellationReason?.trim() || "Sin motivo registrado"}
          </p>
        </Card>
      )}

      {order.observations?.trim() && (
        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Observaciones del pedido
          </h2>
          <p className="text-sm text-white font-semibold whitespace-pre-line">
            {order.observations.trim()}
          </p>
        </Card>
      )}

      <Card className="rounded-20" padding="p-5">
        <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
          Tiempo estimado de entrega
        </h2>
        {order.estimatedDeliveryAt ? (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-white">Preparación (máx)</dt>
              <dd className="text-white font-semibold tabular-nums">
                {order.estimatedPrepMin ?? "—"} min
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white">Viaje</dt>
              <dd className="text-white font-semibold tabular-nums">
                {order.estimatedTripMin != null ? `${order.estimatedTripMin} min` : "— (retiro o sin ruta)"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white">Entrega estimada</dt>
              <dd className="text-white font-semibold tabular-nums">{etaLabel}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-cream/60">
            Sin estimación (pedido anterior a esta función o sin dirección).
          </p>
        )}
      </Card>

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
                <CustomizationList customizations={detail.customizations} />
              </div>
              <span className="text-white font-semibold tabular-nums">
                {formatCurrency(Number(detail.unitPrice) * detail.quantity)}
              </span>
            </li>
          ))}
        </ul>
        {Number(order.discount) > 0 && (
          <div className="border-t border-cream/10 mt-3 pt-3 grid gap-1.5 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-cream/60">Descuentos</span>
              <span className="font-bold text-emerald-400">
                − {formatCurrency(Number(order.discount))}
              </span>
            </div>
            <AppliedPromotionsList
              promotions={order.appliedPromotions}
              className="pl-2 border-l border-emerald-400/20"
            />
          </div>
        )}
        <div className="border-t border-cream/10 mt-3 pt-3 flex justify-between items-center">
          <span className="font-display font-semibold text-white">Total</span>
          <span className="font-extrabold text-xl text-white">
            {formatCurrency(order.total)}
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
