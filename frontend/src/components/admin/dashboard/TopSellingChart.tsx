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
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
} from "./shared/PeriodSelector";

const TOP_LIMIT = 8;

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

  const periodLabel = periodDescription(period, month, week);

  const rows = (data ?? []).map((item) => ({
    name: truncateName(item.name),
    fullName: item.name,
    revenue: item.revenue,
    totalQuantity: item.totalQuantity,
  }));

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
        <PeriodSelector
          period={period}
          month={month}
          week={week}
          onPeriodChange={setPeriod}
          onMonthChange={setMonth}
          onWeekChange={setWeek}
          label="de facturación"
        />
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
                background: "var(--color-ink-light)",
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