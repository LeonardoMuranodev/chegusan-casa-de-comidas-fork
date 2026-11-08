import { useState } from "react";
import { ArrowRight, Eye, ListChecks } from "lucide-react";
import {
  useUpdateOrderStatus,
  type AdminOrderDto,
} from "../../services/orders";
import {
  FALLBACK_ORDER_STATUSES,
  useAdvanceTarget,
  useCancellationEstados,
  useOrderStatuses,
  useTransitionsMap,
} from "../../services/orderStatuses";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import type { PedidoEstado } from "../../types/pedido";
import OrderBadge from "../pedidos/OrderBadge";
import RowActions from "../ui/RowActions";
import Modal from "../ui/Modal";
import Checkbox from "../ui/Checkbox";
import { formatDate, formatPrice } from "../../utils/format";
import { cancellationReasonPrompt } from "../../utils/cancellationReason";

interface ChooserState {
  order: AdminOrderDto;
  shortId: string;
}

/**
 * Estados alcanzables desde `from` siguiendo el grafo de transiciones. Las
 * cancelaciones se incluyen como destino pero no se recorren (son terminales).
 */
function getReachableTargets(
  from: string,
  transitionsMap: Map<string, PedidoEstado[]>,
  isCancellation: (name: string) => boolean,
): Set<string> {
  const reachable = new Set<string>();
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const target of transitionsMap.get(current) ?? []) {
      if (reachable.has(target)) continue;
      reachable.add(target);
      if (!isCancellation(target)) queue.push(target);
    }
  }
  return reachable;
}

export default function AdminOrdersTable({
  orders,
}: {
  orders: AdminOrderDto[];
}) {
  const { alert, prompt } = useModal();
  const updateStatus = useUpdateOrderStatus();
  const transitionsMap = useTransitionsMap();
  const advanceTarget = useAdvanceTarget();
  const isCancellation = useCancellationEstados();
  const { data: statusesData } = useOrderStatuses();
  const statuses = statusesData ?? FALLBACK_ORDER_STATUSES;
  const orderedStatuses = [...statuses].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const [chooser, setChooser] = useState<ChooserState | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const closeChooser = () => {
    if (busy) return;
    setChooser(null);
    setSelected([]);
  };

  const advance = async (orderId: string, target: string) => {
    if (updateStatus.isPending || busy) return;
    try {
      let reason: string | undefined;
      if (isCancellation(target)) {
        const prompted = await prompt(
          cancellationReasonPrompt(String(orderId).slice(0, 8).toUpperCase()),
        );
        if (prompted === null) return;
        reason = prompted;
      }

      await updateStatus.mutateAsync({
        id: orderId,
        status: target,
        ...(reason ? { reason } : {}),
      });
      await alert({
        title: "Estado actualizado",
        message: `El pedido pasó a "${target}".`,
      });
    } catch (err) {
      await alert({
        title: "No se pudo actualizar el estado",
        message: getErrorMessage(err),
      });
    }
  };

  const handlePick = (order: AdminOrderDto, shortId: string) => {
    const targets = transitionsMap.get(order.currentStatus) ?? [];
    if (targets.length === 0 || updateStatus.isPending) return;
    // El listado muestra el recorrido completo del pedido (estados ya pasados
    // + alcanzables), para marcarlos todos juntos desde un solo modal.
    setSelected([]);
    setChooser({ order, shortId });
  };

  const toggleEstado = (name: string) => {
    setSelected((prev) => {
      if (prev.includes(name)) return prev.filter((n) => n !== name);
      // Cancelar es excluyente: no se puede avanzar y cancelar a la vez.
      if (isCancellation(name)) return [name];
      return [...prev.filter((n) => !isCancellation(n)), name];
    });
  };

  const passedStatuses = chooser
    ? new Set<string>([
        ...(chooser.order.statusHistories?.map((h) => h.status) ?? []),
        chooser.order.currentStatus,
      ])
    : new Set<string>();
  const reachableTargets = chooser
    ? getReachableTargets(
        chooser.order.currentStatus,
        transitionsMap,
        isCancellation,
      )
    : new Set<string>();
  const visibleStatuses = chooser
    ? orderedStatuses.filter(
        (estado) =>
          passedStatuses.has(estado.name) ||
          reachableTargets.has(estado.name),
      )
    : [];

  const confirmSelection = async () => {
    if (!chooser || busy || selected.length === 0) return;
    // Se aplican en orden de catálogo: cada PATCH valida la transición y deja
    // su propia fila de historial.
    const newStatuses = orderedStatuses
      .map((estado) => estado.name)
      .filter((name) => selected.includes(name));
    if (newStatuses.length === 0) return;

    // Valida toda la cadena antes de tocar el pedido: si hay un salto, no se
    // aplica nada a medias.
    let cursor = chooser.order.currentStatus;
    for (const next of newStatuses) {
      const allowed = transitionsMap.get(cursor) ?? [];
      if (!allowed.includes(next as PedidoEstado)) {
        await alert({
          title: "No se pudo actualizar el estado",
          message: `No se puede pasar de "${cursor}" a "${next}". Marcá también los estados intermedios.`,
        });
        return;
      }
      cursor = next;
    }

    setBusy(true);
    let previous = chooser.order.currentStatus;
    try {
      const cancellationStep = newStatuses.find((name) => isCancellation(name));
      let cancellationReason: string | undefined;
      if (cancellationStep) {
        const prompted = await prompt(
          cancellationReasonPrompt(chooser.shortId),
        );
        if (prompted === null) {
          setBusy(false);
          return;
        }
        cancellationReason = prompted;
      }

      for (const next of newStatuses) {
        await updateStatus.mutateAsync({
          id: chooser.order.id,
          status: next,
          ...(cancellationReason && isCancellation(next)
            ? { reason: cancellationReason }
            : {}),
        });
        previous = next;
      }
      setChooser(null);
      setSelected([]);
      await alert({
        title: "Estado actualizado",
        message:
          newStatuses.length === 1
            ? `El pedido pasó a "${newStatuses[0]}".`
            : `El pedido pasó a "${previous}".`,
      });
    } catch (err) {
      await alert({
        title: "No se pudo actualizar el estado",
        message: getErrorMessage(err),
      });
    } finally {
      setBusy(false);
    }
  };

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
        className="hidden md:grid grid-cols-[0.9fr_1.2fr_0.9fr_0.8fr_0.7fr_10rem_4rem] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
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
          const fecha = formatDate(order.creationDate);
          const cliente = order.user
            ? `${order.user.first_name} ${order.user.last_name}`
            : "—";
          const sucursal = order.branch?.name ?? "—";
          // Avance lineal (comportamiento original): primer destino no-cancelación.
          const nextFlow = advanceTarget(order.currentStatus);
          const targets = transitionsMap.get(order.currentStatus) ?? [];

          return (
            <div
              key={order.id}
              role="row"
              className="grid grid-cols-[auto_1fr] md:grid-cols-[0.9fr_1.2fr_0.9fr_0.8fr_0.7fr_10rem_4rem] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center hover:bg-white/[0.03] text-white transition-colors"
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
                className="flex items-center min-w-0 overflow-hidden max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end"
              >
                <OrderBadge estado={order.currentStatus} className="max-w-full truncate" />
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
                            onClick: () => void advance(order.id, nextFlow),
                            disabled: updateStatus.isPending,
                          },
                        ]
                      : []),
                    ...(targets.length
                      ? [
                          {
                            label: "Marcar estados",
                            icon: (
                              <ListChecks
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            ),
                            onClick: () => handlePick(order, shortId),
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
      {chooser && (
        <Modal
          title="Marcar estados"
          message={`Pedido #${chooser.shortId} · Estado actual: ${chooser.order.currentStatus}`}
          onClose={closeChooser}
          actions={[
            {
              label: "Cancelar",
              variant: "secondary",
              disabled: busy,
              onClick: closeChooser,
            },
            {
              label: "Confirmar",
              variant: "primary",
              disabled: busy || selected.length === 0,
              onClick: () => void confirmSelection(),
            },
          ]}
        >
          <div className="space-y-2">
            {visibleStatuses.map((estado) => {
              const passed = passedStatuses.has(estado.name);
              const isCurrent = estado.name === chooser.order.currentStatus;
              return (
                <Checkbox
                  key={estado.id}
                  checked={passed || selected.includes(estado.name)}
                  onChange={() => toggleEstado(estado.name)}
                  disabled={passed || busy}
                  aria-label={estado.name}
                  label={<OrderBadge estado={estado.name as PedidoEstado} />}
                  trailing={
                    <span className="text-[10px] font-bold uppercase tracking-widest text-cream/45">
                      {isCurrent ? "Actual" : passed ? "Ya pasó" : ""}
                    </span>
                  }
                />
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
