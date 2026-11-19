import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCustomersActivity } from "../../../../services/reports/customers";
import PeriodSelector, { periodDescription } from "../shared/PeriodSelector";
import ReportChartShell from "../shared/ReportChartShell";
import { useReportBranchScope } from "../shared/useReportBranchScope";
import { useReportPeriodParams } from "../shared/useReportPeriodParams";
import CustomerMetricCard from "./CustomerMetricCard";

const tooltipStyle = {
  background: "var(--color-ink-light)",
  border: "1px solid rgba(255,255,255,0.15)",
  borderRadius: 12,
  color: "#fff",
  fontSize: 12,
};

export default function CustomersActivitySection() {
  const { period, month, week, onPeriodChange, onMonthChange, onWeekChange } =
    useReportPeriodParams("clientes");
  const { branchLabel } = useReportBranchScope();

  const { data, isLoading, isError } = useCustomersActivity({
    period,
    month: period === "day" ? undefined : month,
    week: period === "week" ? week : undefined,
  });

  const label = periodDescription(period, month, week);
  const hasData = Boolean(data && data.scope.ordersCount > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Cuándo compran los clientes registrados en{" "}
          <strong className="text-cream">{branchLabel}</strong> durante{" "}
          <strong className="text-cream">{label}</strong>. Horarios en zona
          América/Argentina/Buenos_Aires.
        </p>
        <PeriodSelector
          period={period}
          month={month}
          week={week}
          onPeriodChange={onPeriodChange}
          onMonthChange={onMonthChange}
          onWeekChange={onWeekChange}
          label="de días y horarios de clientes"
        />
      </div>

      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={!hasData}
        emptyMessage={`No hay compras de clientes registrados en ${branchLabel} durante ${label}.`}
      >
        {data && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <CustomerMetricCard
                label="Pedidos analizados"
                value={String(data.scope.ordersCount)}
              />
              <CustomerMetricCard
                label="Día con más pedidos"
                value={data.peakDay?.label ?? "—"}
                hint={
                  data.peakDay
                    ? `${data.peakDay.ordersCount} pedidos`
                    : undefined
                }
              />
              <CustomerMetricCard
                label="Horario con más pedidos"
                value={data.peakHour?.label ?? "—"}
                hint={
                  data.peakHour
                    ? `${data.peakHour.ordersCount} pedidos`
                    : undefined
                }
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-cream/10 bg-white/5 p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-cream">
                  Pedidos por día
                </h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={data.byDay}
                    margin={{ top: 4, right: 8, left: -18, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.08)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "#fff", fontWeight: 700 }}
                      formatter={(value) => [`${value ?? 0} pedidos`, "Pedidos"]}
                    />
                    <Bar
                      dataKey="ordersCount"
                      name="Pedidos"
                      fill="hsl(45 100% 50%)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={34}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-2xl border border-cream/10 bg-white/5 p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-cream">
                  Pedidos por horario
                </h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={data.byHour}
                    margin={{ top: 4, right: 8, left: -18, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.08)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      interval={2}
                      tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 10 }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "#fff", fontWeight: 700 }}
                      formatter={(value) => [`${value ?? 0} pedidos`, "Pedidos"]}
                    />
                    <Bar
                      dataKey="ordersCount"
                      name="Pedidos"
                      fill="hsl(160 55% 45%)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={16}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </ReportChartShell>
    </div>
  );
}
