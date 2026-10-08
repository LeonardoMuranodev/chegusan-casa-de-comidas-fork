const esAR = new Intl.NumberFormat("es-AR");

export function formatPrice(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  return esAR.format(n);
}

export function formatBranchAddress(branch: {
  street?: string | null;
  number?: string | null;
  city?: string | null;
}): string {
  const street = branch.street?.trim() ?? "";
  const number = branch.number?.trim() ?? "";
  const city = branch.city?.trim() ?? "";
  return `${street} ${number}, ${city}`.trim().replace(/^,/, "").trim() || "—";
}

export function formatSchedule(branch: {
  schedules?: { dayOfWeek: number; openingTime: string; closingTime: string }[] | null;
}): string {
  const schedules = branch.schedules;
  if (!schedules || schedules.length === 0) return "Horario no disponible";
  const today = new Date().getDay();
  const todaySched = schedules.find((schedule) => schedule.dayOfWeek === today);
  const fmt = (t: string) => t.slice(0, 5);
  if (todaySched)
    return `${fmt(todaySched.openingTime)} – ${fmt(todaySched.closingTime)}`;
  return `${fmt(schedules[0].openingTime)} – ${fmt(schedules[0].closingTime)}`;
}
