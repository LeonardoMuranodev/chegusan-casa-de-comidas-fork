import { Check, Flame, Package } from "lucide-react";
import Badge from "../ui/Badge";
import {
  FALLBACK_ORDER_STATUSES,
  getFlowEstados,
  useCancellationEstados,
  useOrderStatuses,
} from "../../services/orderStatuses";
import type { PedidoEstado } from "../../types/pedido";

type EstadoItem = {
  label: string;
  time: string | null;
  dateTime: string | null;
  desc: string;
  variant: "done" | "active" | "muted";
};

function IconDone() {
  return <Check className="w-5 h-5" aria-hidden="true" />;
}
function IconFlame() {
  return <Flame className="w-5 h-5" aria-hidden="true" />;
}
function IconPackage() {
  return <Package className="w-5 h-5" aria-hidden="true" />;
}

type Props = {
  statusHistories?: { status: PedidoEstado; dateTime: string }[];
  currentStatus?: PedidoEstado;
  branchAddress?: string | null;
};

export default function OrderStatusTimeline({
  statusHistories,
  currentStatus,
  branchAddress,
}: Props) {
  const { data } = useOrderStatuses();
  const statuses = data ?? FALLBACK_ORDER_STATUSES;
  const isCancellation = useCancellationEstados();

  if (!statusHistories || statusHistories.length === 0) {
    return (
      <div
        role="status"
        className="mt-6 rounded-20 bg-cream/10 border-1.5 border-cream/15 p-5 text-center"
      >
        <p className="text-sm text-white/60">Cargando estados...</p>
      </div>
    );
  }

  const reached = new Map<string, string>();
  for (const history of [...statusHistories].sort(
    (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
  )) {
    if (!reached.has(history.status)) reached.set(history.status, history.dateTime);
  }

  // Flujo lineal = estados activos del catálogo sin la rama de cancelación.
  const flow: PedidoEstado[] = getFlowEstados(statuses);
  const isCancelled = currentStatus
    ? isCancellation(currentStatus)
    : false;
  // Un pedido puede estar en un estado fuera del flujo: una cancelación, o un
  // estado que se desactivó mientras el pedido lo tenía. En ambos casos se
  // muestra igual al final, después de los pasos alcanzados.
  const outsideFlow =
    currentStatus !== undefined && !flow.includes(currentStatus);
  const timelineFlow: PedidoEstado[] = isCancelled || outsideFlow
    ? [...flow.filter((state) => reached.has(state)), currentStatus!]
    : flow;

  const timeline: EstadoItem[] = timelineFlow.map((state) => {
    const dateTime = reached.get(state) ?? null;
    const isActive = state === currentStatus;

    if (!dateTime) {
      return {
        label: state,
        time: null,
        dateTime: null,
        desc: "Pendiente",
        variant: "muted" as const,
      };
    }

    return {
      label: state,
      time: new Date(dateTime).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      dateTime,
      desc: isActive ? "Estado actual" : "Completado",
      variant: isActive ? ("active" as const) : ("done" as const),
    };
  });

  return (
    <div className="mt-6 relative isolate">
      <div
        aria-hidden="true"
        className="absolute left-4.5 top-3 bottom-8 w-0.5 bg-zinc-200 -z-10"
      ></div>
      <ol className="grid gap-5 relative z-10">
        {timeline.map((entry) => (
          <li
            key={entry.label}
            aria-current={entry.variant === "active" ? "step" : undefined}
            className={`flex gap-4 ${entry.variant === "muted" ? "opacity-40" : ""}`}
          >
            <div
              className={`w-9 h-9 rounded-full grid place-items-center shrink-0 ${
                entry.variant === "done"
                  ? "bg-emerald-500 text-white"
                  : entry.variant === "active"
                    ? "bg-brand text-white"
                    : "bg-zinc-100 text-ink border"
              }`}
            >
              {entry.variant === "done" ? (
                <IconDone />
              ) : entry.variant === "active" ? (
                <IconFlame />
              ) : (
                <IconPackage />
              )}
            </div>
            <div
              className={`flex-1 rounded-2xl p-4 border-1.5 backdrop-blur-xl ${
                entry.variant === "muted"
                  ? "bg-white/5 text-white/60 border-dashed border-white/10"
                  : "bg-cream/10 text-cream border-cream/15"
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="font-display font-bold">{entry.label}</span>
                {entry.dateTime && (
                  <Badge>
                    <time dateTime={entry.dateTime}>{entry.time}</time>
                  </Badge>
                )}
              </div>
              <p
                className={`text-sm ${entry.variant === "done" ? "text-white/80" : entry.variant === "muted" ? "text-white/70" : "text-white"}`}
              >
                {entry.desc}
              </p>
              {entry.variant === "active" && branchAddress && (
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                  <Badge variant="secondary">{branchAddress}</Badge>
                </div>
              )}
              {entry.variant === "muted" &&
                statuses.find((status) => status.name === entry.label)
                  ?.triggersDeliveryEta && (
                  <p className="text-sm text-white/60">
                    El repartidor te avisa al salir.
                  </p>
                )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
