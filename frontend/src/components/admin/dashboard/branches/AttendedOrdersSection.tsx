import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAttendedOrders } from "../../../../services/reports/branches";
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
  type ReportPeriod,
} from "../shared/PeriodSelector";
import ReportChartShell from "../shared/ReportChartShell";

function truncateName(name: string) {
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

export default function AttendedOrdersSection() {
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);

  const { data, isLoading, isError } = useAttendedOrders({
    period,
    month: period === "day" ? undefined : month,
    week: period === "week" ? week : undefined,
  });

  const rows = (data?.data ?? []).map((item) => ({
    name: truncateName(item.branchName),
    fullName: item.branchName,
    attended: item.attendedCount,
  }));
  const total = data?.total ?? 0;
  const label = periodDescription(period, month, week);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Pedidos atendidos (solo <strong className="text-cream">Entregado</strong>) en{" "}
          <strong className="text-cream">{label}</strong>
          {rows.length > 0 && (
            <>
              : <strong className="text-cream">{total}</strong> en total.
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
          label="de pedidos atendidos"
        />
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage={`Todavía no hay pedidos entregados en ${label}.`}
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
              allowDecimals={false}
              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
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
                name === "Atendidos" ? [`${value ?? 0} pedidos`, name] : [value ?? 0, name]
              }
            />
            <Bar
              dataKey="attended"
              name="Atendidos"
              fill="hsl(45 100% 50%)"
              radius={[0, 6, 6, 0]}
              maxBarSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </ReportChartShell>
    </div>
  );
}
