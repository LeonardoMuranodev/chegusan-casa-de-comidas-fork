const esAR = new Intl.NumberFormat("es-AR");

/** Formatters numéricos cacheados por cantidad de decimales. */
const esARByPrecision = new Map<number, Intl.NumberFormat>();
function numberFormatter(maxFractionDigits: number): Intl.NumberFormat {
  let formatter = esARByPrecision.get(maxFractionDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat("es-AR", {
      maximumFractionDigits: maxFractionDigits,
    });
    esARByPrecision.set(maxFractionDigits, formatter);
  }
  return formatter;
}

const esARDate = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/**
 * Símbolo de la moneda del proyecto. Vive acá y no inline en cada vista para
 * que el día que cambie la moneda se edite un solo archivo.
 */
export const CURRENCY_SYMBOL = "AR$";

export function formatDate(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return esARDate.format(date);
}

export function formatDateDMY(dateStr?: string | null): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
}

export function formatPrice(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  return esAR.format(n);
}

/** Monto con el símbolo de moneda del proyecto: "AR$ 1.234". */
export function formatCurrency(value: number | string): string {
  return `${CURRENCY_SYMBOL} ${formatPrice(value)}`;
}

/** Monto compacto para ejes de gráficos: "$1.234". */
export function formatCurrencyShort(value: number | string): string {
  return `$${formatPrice(value)}`;
}

/** Número agrupado es-AR con decimales configurables. */
export function formatNumber(
  value: number | string,
  maxFractionDigits = 2,
): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  return numberFormatter(maxFractionDigits).format(n);
}

/** Recorta nombres largos para ejes de gráficos, conservando el original aparte. */
export function truncateName(value: string, maxLength = 20): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trimEnd()}…`;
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

export interface BranchStatusBadge {
  isOpen: boolean;
  status: "OPEN" | "BREAK" | "CLOSED";
  label: string;
  badgeClass: string;
}

export function formatSchedule(branch: {
  schedules?: { dayOfWeek: number; openingTime: string; closingTime: string }[] | null;
}): string {
  const schedules = branch.schedules;
  if (!schedules || schedules.length === 0) return "Horario no disponible";
  const today = new Date().getDay();
  const fmt = (t: string) => t.slice(0, 5);

  const todayShifts = schedules
    .filter((s) => s.dayOfWeek === today)
    .sort((a, b) => a.openingTime.localeCompare(b.openingTime));

  if (todayShifts.length > 0) {
    return todayShifts
      .map((s) => `${fmt(s.openingTime)} - ${fmt(s.closingTime)}`)
      .join(" / ");
  }

  // Si hoy no abre, mostrar el próximo día disponible
  const nextDay = [...schedules]
    .map((s) => s.dayOfWeek)
    .sort((a, b) => ((a - today + 7) % 7) - ((b - today + 7) % 7))[0];

  const nextShifts = schedules
    .filter((s) => s.dayOfWeek === nextDay)
    .sort((a, b) => a.openingTime.localeCompare(b.openingTime));

  const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  return `${dayNames[nextDay]}: ${nextShifts.map((s) => `${fmt(s.openingTime)} - ${fmt(s.closingTime)}`).join(" / ")}`;
}

export function getBranchStatusBadge(branch: {
  schedules?: { dayOfWeek: number; openingTime: string; closingTime: string }[] | null;
  isActive?: boolean;
}): BranchStatusBadge {
  if (branch.isActive === false) {
    return {
      isOpen: false,
      status: "CLOSED",
      label: "Inactiva",
      badgeClass: "bg-red-500/10 text-red-400 border-red-500/20",
    };
  }

  const schedules = branch.schedules;
  if (!schedules || schedules.length === 0) {
    return {
      isOpen: false,
      status: "CLOSED",
      label: "Cerrado",
      badgeClass: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
    };
  }

  const now = new Date();
  const currentDay = now.getDay();
  const currentMin = now.getHours() * 60 + now.getMinutes();

  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };

  const todayShifts = schedules
    .filter((s) => s.dayOfWeek === currentDay)
    .map((s) => ({
      ...s,
      openMin: toMin(s.openingTime),
      closeMin: toMin(s.closingTime),
    }))
    .sort((a, b) => a.openMin - b.openMin);

  if (todayShifts.length === 0) {
    return {
      isOpen: false,
      status: "CLOSED",
      label: "Cerrado hoy",
      badgeClass: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
    };
  }

  for (const shift of todayShifts) {
    if (currentMin >= shift.openMin && currentMin < shift.closeMin) {
      return {
        isOpen: true,
        status: "OPEN",
        label: "Abierto ahora",
        badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      };
    }
  }

  const upcoming = todayShifts.filter((s) => s.openMin > currentMin);
  if (upcoming.length > 0) {
    const past = todayShifts.filter((s) => s.closeMin <= currentMin);
    if (past.length > 0) {
      return {
        isOpen: false,
        status: "BREAK",
        label: `En descanso · Abre ${upcoming[0].openingTime.slice(0, 5)}`,
        badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      };
    }
    return {
      isOpen: false,
      status: "CLOSED",
      label: `Abre hoy ${upcoming[0].openingTime.slice(0, 5)}`,
      badgeClass: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
    };
  }

  return {
    isOpen: false,
    status: "CLOSED",
    label: "Cerrado por hoy",
    badgeClass: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  };
}
