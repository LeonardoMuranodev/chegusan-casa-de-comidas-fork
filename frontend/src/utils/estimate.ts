import { useEffect, useState } from "react";
import type { PedidoEstado } from "../types/pedido";

export const TERMINAL_ORDER_STATUSES: PedidoEstado[] = ["Entregado", "Cancelado"];

// Solo los pedidos no terminales llevan badge de ETA en el historial.
export function isActiveOrder(status: PedidoEstado): boolean {
  return !TERMINAL_ORDER_STATUSES.includes(status);
}

// Minutos enteros restantes hasta el ETA (techo). null si no hay ETA válido.
export function minutesUntilDelivery(estimatedDeliveryAt: string | null | undefined, now = Date.now()): number | null {
  if (!estimatedDeliveryAt) return null;
  const eta = new Date(estimatedDeliveryAt).getTime();
  if (!Number.isFinite(eta)) return null;
  return Math.ceil((eta - now) / 60_000);
}

// Texto del countdown: solo minutos, "llega pronto" al llegar a cero.
export function countdownText(minutes: number | null): string {
  if (minutes == null) return "";
  if (minutes <= 0) return "Llega pronto";
  return `Llega en ${minutes} min`;
}

// Hora de llegada "19:35" para badges compactos.
export function formatEtaTime(estimatedDeliveryAt: string | null | undefined): string | null {
  if (!estimatedDeliveryAt) return null;
  const date = new Date(estimatedDeliveryAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}

// Retrasa un valor para no spamear al backend en cada keystroke.
export function useDebouncedValue<T>(value: T, delayMs = 500): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
