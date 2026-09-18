import { DAY_LABELS } from "../types/promotion";

export function formatValidDays(days: number[]): string {
  if (!days.length) return "Sin días";
  return [...days]
    .sort((a, b) => a - b)
    .map((day) => DAY_LABELS[day])
    .join(" · ");
}

export function formatTimeRange(startTime: string, endTime: string): string {
  const fmt = (t: string) => (t ? t.slice(0, 5) : "--:--");
  return `${fmt(startTime)} a ${fmt(endTime)}`;
}