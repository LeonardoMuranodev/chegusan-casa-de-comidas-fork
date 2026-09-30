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
  week: "la última semana",
  month: "el último mes",
};

function truncateName(name: string) {
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

export default function TopSellingChart() {
  const [period, setPeriod] = useState<TopProductsPeriod>("day");

  const { data, isLoading } = useTopProducts(TOP_LIMIT, period);

  const rows = (data ?? []).map((item) => ({
    name: truncateName(item.name),
    fullName: item.name,
    revenue: item.revenue,
    totalQuantity: item.totalQuantity,
  }));

  if (isLoading) {
    return (
      <div className="h-64 rounded-xl bg-white/5 border-1.5 border-cream/10 animate-pulse" />
    );
  }

  if (rows.length === 0) {
    return (
      <div className="h-64 grid place-items-center rounded-xl bg-white/5 border-1.5 border-cream/10 px-4">
        <p className="text-sm text-cream/50 text-center">
          No hay ventas registradas en {PERIOD_LABEL[period]}.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Top {rows.length} productos por facturación en{" "}
          <strong className="text-cream">{PERIOD_LABEL[period]}</strong> (sin
          pedidos cancelados), ordenados de mayor a menor.
        </p>
        <div
          className="flex items-center gap-1 rounded-full bg-white/10 border-1.5 border-cream/15 p-1"
          role="group"
          aria-label={`Período de facturación: ${PERIOD_LABEL[period]}`}
        >
          {PERIODS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === period}
              onClick={() => setPeriod(id)}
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
    </div>
  );
}