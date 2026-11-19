import { Timer, Store, Clock, AlertTriangle, AlertCircle, MapPin, PauseCircle } from "lucide-react";
import type { EstimatePreviewDto } from "../../services/orders";
import { getErrorMessage, ApiError } from "../../services/api";

type Props = {
  isLoading: boolean;
  estimate?: EstimatePreviewDto;
  error?: unknown;
};

// Línea de estimación y estado operacional en el resumen del carrito.
export default function EstimatePreview({ isLoading, estimate, error }: Props) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Calculando tiempo de entrega…"
        className="flex justify-between items-center animate-pulse motion-reduce:animate-none"
      >
        <span className="text-white/60 flex items-center gap-1.5">
          <Timer className="w-3.5 h-3.5" aria-hidden="true" />
          Tiempo de entrega
        </span>
        <span className="h-4 w-24 rounded-full bg-white/10" />
      </div>
    );
  }

  if (error) {
    const isApiError = error instanceof ApiError;
    const code = isApiError ? error.code : "";
    const isClosed = code === "BRANCHES_CLOSED" || code === "BRANCH_CLOSED";
    const isStockError =
      code === "NO_STOCK_IN_AREA" ||
      code === "PRODUCT_OUT_OF_STOCK" ||
      code === "PRODUCT_INSUFFICIENT_STOCK";

    if (code === "STORE_PAUSED") {
      return (
        <div className="rounded-2xl bg-brand/15 border border-brand/40 p-3.5 text-xs text-cream flex items-start gap-2.5">
          <PauseCircle className="w-4 h-4 text-brand shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <p className="font-bold text-brand">Local en pausa temporal</p>
            <p className="text-cream/80 break-words leading-relaxed">{getErrorMessage(error)}</p>
          </div>
        </div>
      );
    }

    if (code === "OUT_OF_COVERAGE") {
      return (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
          <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <p className="font-bold text-amber-300">Fuera de zona de entrega</p>
            <p className="text-white/80 break-words leading-relaxed">{getErrorMessage(error)}</p>
          </div>
        </div>
      );
    }

    if (isClosed) {
      return (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <p className="font-bold text-amber-300">Sucursales no disponibles</p>
            <p className="text-white/80 break-words leading-relaxed">{getErrorMessage(error)}</p>
          </div>
        </div>
      );
    }

    if (isStockError) {
      return (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <p className="font-bold text-rose-300">Disponibilidad en sucursales abiertas</p>
            <p className="text-white/80 break-words leading-relaxed">{getErrorMessage(error)}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-200 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
        <p className="min-w-0 break-words text-white/80">{getErrorMessage(error)}</p>
      </div>
    );
  }

  if (!estimate) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <span className="text-white/60 flex min-w-0 items-start gap-1.5 break-words pr-3">
          <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Tiempo de entrega
        </span>
        <span className="shrink-0 text-right font-bold tabular-nums">
          ~{estimate.totalMinutes} min
          <span className="font-normal text-white/50">
            {" "}
            ({estimate.prepMinutes} prep
            {estimate.tripMinutes != null ? ` + ${estimate.tripMinutes} viaje` : ""})
          </span>
        </span>
      </div>

      {estimate.branchName && (
        <div className="flex items-center gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 px-3 py-2 text-xs text-cyan-200">
          <Store className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="min-w-0 break-words leading-tight">
            Tu pedido será despachado desde{" "}
            <span className="font-bold text-white">{estimate.branchName}</span>{" "}
            para garantizar todos tus productos seleccionados.
          </span>
        </div>
      )}
    </div>
  );
}
