export type ReportPeriod = "day" | "week" | "month";

export const PERIODS: { id: ReportPeriod; label: string }[] = [
  { id: "day", label: "Día" },
  { id: "week", label: "Semana" },
  { id: "month", label: "Mes" },
];

const WEEKS = [1, 2, 3, 4, 5];

export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function currentWeek() {
  return Math.min(5, Math.max(1, Math.ceil(new Date().getDate() / 7)));
}

export function defaultWeekFor(month: string) {
  if (month === currentMonth()) return currentWeek();
  const [year, monthIndex] = month.split("-").map(Number);
  const lastDay = new Date(year, monthIndex, 0).getDate();
  return Math.min(5, Math.max(1, Math.ceil(lastDay / 7)));
}

export function monthLabel(yearMonth: string) {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
}

export function weekLabel(month: string, week: number) {
  return `la semana ${week} de ${monthLabel(month)}`;
}

export function periodDescription(
  period: ReportPeriod,
  month: string,
  week: number,
) {
  if (period === "month") return monthLabel(month);
  if (period === "week") return weekLabel(month, week);
  return "el día de hoy";
}

function buildMonthOptions(): { value: string; label: string }[] {
  const now = new Date();
  const options: { value: string; label: string }[] = [];
  for (let i = 0; i < 12; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    options.push({ value, label: monthLabel(value) });
  }
  return options;
}

const MONTH_OPTIONS = buildMonthOptions();

import ReportSelect from "./ReportSelect";

interface PeriodSelectorProps {
  period: ReportPeriod;
  month: string;
  week: number;
  onPeriodChange: (period: ReportPeriod) => void;
  onMonthChange: (month: string) => void;
  onWeekChange: (week: number) => void;
  /** Base para los aria-label, ej. "de ventas por sucursal". */
  label: string;
}

/**
 * Selector Día/Semana/Mes compartido por todos los reportes con período.
 * Mismo comportamiento que el gráfico de facturación: mes requerido para
 * semana/mes, semana 1-5 dentro del mes.
 */
export default function PeriodSelector({
  period,
  month,
  week,
  onPeriodChange,
  onMonthChange,
  onWeekChange,
  label,
}: PeriodSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {period !== "day" && (
        <ReportSelect
          label="Mes"
          ariaLabel={`Seleccionar mes ${label}`}
          value={month}
          onChange={(nextMonth) => {
            onMonthChange(nextMonth);
            if (period === "week") onWeekChange(defaultWeekFor(nextMonth));
          }}
          options={MONTH_OPTIONS}
        />
      )}
      {period === "week" && (
        <ReportSelect
          label="Semana"
          ariaLabel={`Seleccionar semana del mes ${label}`}
          value={String(week)}
          onChange={(nextWeek) => onWeekChange(Number(nextWeek))}
          options={WEEKS.map((option) => ({ value: String(option), label: String(option) }))}
        />
      )}
      <div
        className="flex items-center gap-1 rounded-full bg-white/10 border-1.5 border-cream/15 p-1"
        role="group"
        aria-label={`Período ${label}`}
      >
        {PERIODS.map(({ id, label: periodLabel }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === period}
            onClick={() => {
              onPeriodChange(id);
              if (id === "week") onWeekChange(defaultWeekFor(month));
            }}
            className={[
              "rounded-full px-3 py-1 text-xs font-bold transition-colors",
              id === period
                ? "bg-brand text-white shadow"
                : "text-cream/70 hover:text-cream hover:bg-white/5",
            ].join(" ")}
          >
            {periodLabel}
          </button>
        ))}
      </div>
    </div>
  );
}
