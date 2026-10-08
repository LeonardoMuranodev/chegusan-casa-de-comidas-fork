import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTopProducts, type TopProductsPeriod } from "../../../services/orders";
import { formatPrice } from "../../../utils/format";

const TOP_LIMIT = 8;

const PERIODS: { id: TopProductsPeriod; label: string }[] = [
  { id: "day", label: "Día" },
  { id: "week", label: "Semana" },
  { id: "month", label: "Mes" },
];

const PERIOD_LABEL: Record<TopProductsPeriod, string> = {
  day: "el día de hoy",
  week: "la semana seleccionada",
  month: "el mes seleccionado",
};

const WEEKS = [1, 2, 3, 4, 5];

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function currentWeek() {
  return Math.min(5, Math.max(1, Math.ceil(new Date().getDate() / 7)));
}

function defaultWeekFor(month: string) {
  if (month === currentMonth()) return currentWeek();
  const [year, monthIndex] = month.split("-").map(Number);
  const lastDay = new Date(year, monthIndex, 0).getDate();
  return Math.min(5, Math.max(1, Math.ceil(lastDay / 7)));
}

function monthLabel(yearMonth: string) {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
}

function weekLabel(month: string, week: number) {
  return `la semana ${week} de ${monthLabel(month)}`;
}

function buildMonthOptions(): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  for (let month = 12; month >= 1; month -= 1) {
    const value = `2026-${String(month).padStart(2, "0")}`;
    options.push({ value, label: monthLabel(value) });
  }
  return options;
}

const MONTH_OPTIONS = buildMonthOptions();

function truncateName(name: string) {
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

export default function TopSellingChart() {
  const [period, setPeriod] = useState<TopProductsPeriod>("month");
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);

  const { data, isLoading } = useTopProducts(
    TOP_LIMIT,
    period,
    period === "day" ? undefined : month,
    period === "week" ? week : undefined,
  );

  const periodLabel =
    period === "month"
      ? monthLabel(month)
      : period === "week"
        ? weekLabel(month, week)
        : PERIOD_LABEL[period];

  const rows = (data ?? []).map((item) => ({
    name: truncateName(item.name),
    fullName: item.name,
    revenue: item.revenue,
    totalQuantity: item.totalQuantity,
  }));

  const selectStyle =
    "rounded-lg bg-white/10 border-1.5 border-cream/15 px-2 py-1 text-xs font-bold text-cream focus:border-brand focus:outline-none";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {rows.length > 0 ? (
            <>
              Top {rows.length} productos por facturación en{" "}
              <strong className="text-cream">{periodLabel}</strong> (sin pedidos
              cancelados), ordenados de mayor a menor.
            </>
          ) : (
            <>
              Ventas por facturación en{" "}
              <strong className="text-cream">{periodLabel}</strong> (sin pedidos
              cancelados).
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {period !== "day" && (
            <label className="flex items-center gap-2 text-xs font-bold text-cream/70">
              Mes
              <select
                value={month}
                onChange={(event) => {
                  const nextMonth = event.target.value;
                  setMonth(nextMonth);
                  if (period === "week") setWeek(defaultWeekFor(nextMonth));
                }}
                aria-label="Seleccionar mes de facturación"
                className={selectStyle}
              >
                {MONTH_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-zinc-900 text-cream">
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {period === "week" && (
            <label className="flex items-center gap-2 text-xs font-bold text-cream/70">
              Semana
              <select
                value={week}
                onChange={(event) => setWeek(Number(event.target.value))}
                aria-label="Seleccionar semana del mes de facturación"
                className={selectStyle}
              >
                {WEEKS.map((option) => (
                  <option key={option} value={option} className="bg-zinc-900 text-cream">
                    {option}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div
            className="flex items-center gap-1 rounded-full bg-white/10 border-1.5 border-cream/15 p-1"
            role="group"
            aria-label={`Período de facturación: ${periodLabel}`}
          >
            {PERIODS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === period}
                onClick={() => {
                  setPeriod(id);
                  if (id === "week") setWeek(defaultWeekFor(month));
                }}
                className={[
                  "rounded-full px-3 py-1 text-xs font-bold transition-colors",
                  id === period
                    ? "bg-brand text-white shadow"
                    : "text-cream/70 hover:text-cream hover:bg-white/5",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {isLoading ? (
        <div className="h-64 rounded-xl bg-white/5 border-1.5 border-cream/10 animate-pulse" />
      ) : rows.length === 0 ? (
        <div className="h-64 grid place-items-center rounded-xl bg-white/5 border-1.5 border-cream/10 px-4">
          <p className="text-sm text-cream/50 text-center">
            No hay ventas registradas en {periodLabel}
            {period === "month"
              ? " — probá otro mes."
              : period === "week"
                ? " — probá otra semana o mes."
                : "."}
          </p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.08)"
              horizontal={false}
            />
            <XAxis
              type="number"
              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
              tickFormatter={(value) => `$${formatPrice(value)}`}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={150}
              tick={{ fill: "rgba(255,255,255,0.7)", fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.05)" }}
              contentStyle={{
                background: "#171717",
                border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 12,
                color: "#fff",
                fontSize: 12,
              }}
              labelStyle={{ color: "#fff", fontWeight: 700 }}
              formatter={(value, name) =>
                name === "Facturación" ? [`AR$ ${formatPrice(Number(value))}`, name] : [value ?? 0, name]
              }
            />
            <Bar dataKey="revenue" name="Facturación" fill="hsl(45 100% 50%)" radius={[0, 6, 6, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}