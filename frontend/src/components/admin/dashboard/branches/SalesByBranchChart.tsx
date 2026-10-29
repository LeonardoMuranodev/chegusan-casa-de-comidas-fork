import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useBranchSales } from "../../../../services/reports/branches";
import { formatPrice } from "../../../../utils/format";
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
  type ReportPeriod,
} from "../shared/PeriodSelector";
import ReportChartShell from "../shared/ReportChartShell";

type Metric = "revenue" | "orders";

function truncateName(name: string) {
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

export default function SalesByBranchChart() {
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);
  const [metric, setMetric] = useState<Metric>("revenue");

  const { data, isLoading, isError } = useBranchSales({
    period,
    month: period === "day" ? undefined : month,
    week: period === "week" ? week : undefined,
  });

  const rows = (data?.data ?? []).map((item) => ({
    name: truncateName(item.branchName),
    fullName: item.branchName,
    revenue: item.revenue,
    orders: item.ordersCount,
    ticket: item.averageTicket,
  }));
  const label = periodDescription(period, month, week);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {rows.length > 0 ? (
            <>
              Ventas por sucursal en <strong className="text-cream">{label}</strong> (sin
              pedidos cancelados)
              {data ? (
                <>
                  : {data.totals.ordersCount} pedidos, AR$ {formatPrice(data.totals.revenue)} en
                  total.
                </>
              ) : (
                "."
              )}
            </>
          ) : (
            <>Ventas por sucursal en <strong className="text-cream">{label}</strong>.</>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-full bg-white/10 border-1.5 border-cream/15 p-1"
            role="group"
            aria-label="Métrica de ventas por sucursal"
          >
            {(
              [
                { id: "revenue", label: "Facturación" },
                { id: "orders", label: "Pedidos" },
              ] as const
            ).map(({ id, label: metricLabel }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === metric}
                onClick={() => setMetric(id)}
                className={[
                  "rounded-full px-3 py-1 text-xs font-bold transition-colors",
                  id === metric
                    ? "bg-brand text-white shadow"
                    : "text-cream/70 hover:text-cream hover:bg-white/5",
                ].join(" ")}
              >
                {metricLabel}
              </button>
            ))}
          </div>
          <PeriodSelector
            period={period}
            month={month}
            week={week}
            onPeriodChange={setPeriod}
            onMonthChange={setMonth}
            onWeekChange={setWeek}
            label="de ventas por sucursal"
          />
        </div>
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage={`No hay ventas registradas en ${label}.`}
      >
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.08)"
              horizontal={false}
            />
            <XAxis
              type="number"
              allowDecimals={metric === "orders"}
              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
              tickFormatter={(value) =>
                metric === "revenue" ? `$${formatPrice(Number(value))}` : String(value)
              }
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
              formatter={(value, name, props) => {
                const ticket = (props?.payload as { ticket?: number } | undefined)?.ticket ?? 0;
                if (name === "Facturación")
                  return [`AR$ ${formatPrice(Number(value))} (ticket AR$ ${formatPrice(ticket)})`, name];
                return [`${value ?? 0} pedidos (ticket AR$ ${formatPrice(ticket)})`, name];
              }}
            />
            {metric === "revenue" ? (
              <Bar dataKey="revenue" name="Facturación" fill="hsl(45 100% 50%)" radius={[0, 6, 6, 0]} maxBarSize={24} />
            ) : (
              <Bar dataKey="orders" name="Pedidos" fill="hsl(45 100% 50%)" radius={[0, 6, 6, 0]} maxBarSize={24} />
            )}
          </BarChart>
        </ResponsiveContainer>
      </ReportChartShell>
    </div>
  );
}
