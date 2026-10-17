import { Timer, Store } from "lucide-react";
import type { EstimatePreviewDto } from "../../services/orders";

type Props = {
  isLoading: boolean;
  estimate?: EstimatePreviewDto;
};

// Línea de estimación en el resumen del carrito. Silenciosa ante errores:
// nunca bloquea el checkout.
export default function EstimatePreview({ isLoading, estimate }: Props) {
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
  if (!estimate) return null;
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-white/60 flex items-center gap-1.5">
          <Timer className="w-3.5 h-3.5" aria-hidden="true" />
          Tiempo de entrega
        </span>
        <span className="font-bold tabular-nums">
          ~{estimate.totalMinutes} min
          <span className="font-normal text-white/50">
            {" "}
            ({estimate.prepMinutes} prep
            {estimate.tripMinutes != null ? ` + ${estimate.tripMinutes} viaje` : ""})
          </span>
        </span>
      </div>

      {estimate.branchName && (
        <div className="flex items-center gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 px-3 py-1.5 text-xs text-cyan-200">
          <Store className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="leading-tight">
            Tu pedido será despachado desde <span className="font-semibold text-white">{estimate.branchName}</span> para garantizar todos tus productos seleccionados.
          </span>
        </div>
      )}
    </div>
  );
}
