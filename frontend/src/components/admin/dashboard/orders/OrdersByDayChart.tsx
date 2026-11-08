import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOrdersByDay } from "../../../../services/reports/orders";
import PeriodSelector, { periodDescription } from "../shared/PeriodSelector";
import ReportChartShell from "../shared/ReportChartShell";
import { useReportPeriodParams } from "../shared/useReportPeriodParams";
import { buildOrdersByDayRows } from "./ordersChartsShared";

export default function OrdersByDayChart() {
  const { period, month, week, onPeriodChange, onMonthChange, onWeekChange } =
    useReportPeriodParams();

  const { data, isLoading, isError } = useOrdersByDay({
    period,
    month: period === "day" ? undefined : month,
    week: period === "week" ? week : undefined,
  });

  const rows = buildOrdersByDayRows(data?.data);
  const label = periodDescription(period, month, week);
  // La serie viene rellena con ceros: el vacío real lo marca el total.
  const isEmpty = (data?.totals.ordersCount ?? 0) === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {!isEmpty ? (
            <>
              Pedidos por día en{" "}
              <strong className="text-cream">{label}</strong> (todos los
              pedidos)
            </>
          ) : (
            <>
              Pedidos por día en <strong className="text-cream">{label}</strong>.
            </>
          )}
        </p>
        <PeriodSelector
          period={period}
          month={month}
          week={week}
          onPeriodChange={onPeriodChange}
          onMonthChange={onMonthChange}
          onWeekChange={onWeekChange}
          label="de pedidos por día"
        />
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={isEmpty}
        emptyMessage={`No hay pedidos en ${label}.`}
      >
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={rows}
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.08)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              interval="preserveStartEnd"
              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 10 }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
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
              labelFormatter={(_, payload) => {
                const row = payload?.[0]?.payload as
                  | { fullDate?: string }
                  | undefined;
                return row?.fullDate ?? "";
              }}
              formatter={(value) => [`${value ?? 0} pedidos`, "Pedidos"]}
            />
            <Bar
              dataKey="orders"
              name="Pedidos"
              fill="hsl(45 100% 50%)"
              radius={[6, 6, 0, 0]}
              maxBarSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </ReportChartShell>
    </div>
  );
}
