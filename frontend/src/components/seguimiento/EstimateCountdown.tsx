import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import Card from "../ui/Card";
import type { OrderDto } from "../../services/orders";
import { isTerminalEstado } from "../../services/orderStatuses";
import { countdownText, minutesUntilDelivery } from "../../utils/estimate";

type Props = {
  order?: OrderDto;
  /** Rol terminal resuelto con el catálogo (los nombres son configurables). */
  isTerminal?: boolean;
};

// Countdown en minutos enteros hasta estimatedDeliveryAt. Al llegar a cero
// muestra "Llega pronto". En retiro (sin viaje) usa wording de "listo".
// No renderiza nada para pedidos terminales o sin estimación (p.ej. viejos).
export default function EstimateCountdown({ order, isTerminal }: Props) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!order?.estimatedDeliveryAt) return;
    const timer = setInterval(() => setTick((n) => n + 1), 15_000);
    return () => clearInterval(timer);
  }, [order?.estimatedDeliveryAt]);

  if (
    !order ||
    (isTerminal ?? isTerminalEstado(order.currentStatus))
  ) {
    return null;
  }
  const minutes = minutesUntilDelivery(order.estimatedDeliveryAt);
  if (minutes == null) return null;

  const isPickup = order.estimatedTripMin == null;
  const text =
    minutes <= 0 ? "Llega pronto" : isPickup ? `Listo en ~${minutes} min` : countdownText(minutes);

  return (
    <Card className="flex flex-col justify-center">
      <div className="flex items-center gap-2">
        <Timer className="w-5 h-5" aria-hidden="true" />
        <span role="status" className="font-display font-bold text-2xl tabular-nums">
          {text}
        </span>
      </div>
      <p className="mt-1 text-sm text-white/60">
        {isPickup
          ? `Preparación estimada: ${order.estimatedPrepMin ?? "—"} min (retiro).`
          : `Incluye ${order.estimatedPrepMin ?? "—"} min de preparación + ${order.estimatedTripMin ?? "—"} min de viaje.`}
      </p>
    </Card>
  );
}
