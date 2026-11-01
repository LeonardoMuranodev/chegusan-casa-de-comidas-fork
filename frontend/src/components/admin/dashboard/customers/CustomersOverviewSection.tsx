import { useCustomersOverview } from "../../../../services/reports/customers";
import { formatPrice } from "../../../../utils/format";
import PeriodSelector, { periodDescription } from "../shared/PeriodSelector";
import ReportChartShell from "../shared/ReportChartShell";
import { useReportPeriodParams } from "../shared/useReportPeriodParams";
import CustomerMetricCard from "./CustomerMetricCard";

const numberFormatter = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 2,
});

function MetricBar({
  label,
  value,
  percentage,
  tone = "brand",
}: {
  label: string;
  value: string;
  percentage: number;
  tone?: "brand" | "emerald";
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-xs">
        <span className="text-cream/65">{label}</span>
        <span className="font-bold tabular-nums text-cream">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={tone === "emerald" ? "h-full rounded-full bg-emerald-400" : "h-full rounded-full bg-brand"}
          style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
        />
      </div>
    </div>
  );
}

export default function CustomersOverviewSection() {
  const { period, month, week, onPeriodChange, onMonthChange, onWeekChange } =
    useReportPeriodParams("clientes");

  const { data, isLoading, isError } = useCustomersOverview({
    period,
    month: period === "day" ? undefined : month,
    week: period === "week" ? week : undefined,
  });

  const label = periodDescription(period, month, week);
  const hasData = Boolean(data && data.scope.ordersCount > 0);
  const frequency = data?.frequency;
  const newVsRecurring = data?.newVsRecurring;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Compras de clientes registrados en{" "}
          <strong className="text-cream">{label}</strong> (sin pedidos
          cancelados ni invitados).
        </p>
        <PeriodSelector
          period={period}
          month={month}
          week={week}
          onPeriodChange={onPeriodChange}
          onMonthChange={onMonthChange}
          onWeekChange={onWeekChange}
          label="de reportes de clientes"
        />
      </div>

      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={!hasData}
        emptyMessage={`No hay compras de clientes registrados en ${label}.`}
      >
        {data && frequency && newVsRecurring && (
          <div className="flex flex-col gap-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <CustomerMetricCard
                label="Pedidos"
                value={numberFormatter.format(data.scope.ordersCount)}
                hint={`Facturación AR$ ${formatPrice(data.scope.revenue)}`}
              />
              <CustomerMetricCard
                label="Clientes"
                value={numberFormatter.format(data.scope.customersCount)}
                hint="Compradores únicos del período"
              />
              <CustomerMetricCard
                label="Ticket promedio"
                value={`AR$ ${formatPrice(data.ticket.averagePerOrder)}`}
                hint="Por pedido"
              />
              <CustomerMetricCard
                label="Gasto promedio"
                value={`AR$ ${formatPrice(data.ticket.averagePerCustomer)}`}
                hint="Por cliente"
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-cream/10 bg-white/5 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-cream">
                    Frecuencia de compra
                  </h3>
                  <span className="text-xs text-cream/50">
                    Promedio del período
                  </span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-cream/45">
                      Por cliente
                    </p>
                    <p className="font-display text-xl font-bold tabular-nums text-cream">
                      {numberFormatter.format(frequency.ordersPerCustomer)}
                    </p>
                    <p className="text-xs text-cream/50">pedidos</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-cream/45">
                      Equivalente semanal
                    </p>
                    <p className="font-display text-xl font-bold tabular-nums text-cream">
                      {frequency.weeklyRate === null
                        ? "—"
                        : numberFormatter.format(frequency.weeklyRate)}
                    </p>
                    <p className="text-xs text-cream/50">pedidos por semana</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-cream/45">
                      Equivalente mensual
                    </p>
                    <p className="font-display text-xl font-bold tabular-nums text-cream">
                      {frequency.monthlyRate === null
                        ? "—"
                        : numberFormatter.format(frequency.monthlyRate)}
                    </p>
                    <p className="text-xs text-cream/50">pedidos por mes</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  {frequency.distribution.map((row) => (
                    <MetricBar
                      key={row.label}
                      label={row.label}
                      value={`${numberFormatter.format(row.customers)} (${numberFormatter.format(row.percentage)}%)`}
                      percentage={row.percentage}
                    />
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-cream/10 bg-white/5 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-cream">
                    Nuevos vs. recurrentes
                  </h3>
                  <span className="text-xs text-cream/50">
                    Primera compra histórica
                  </span>
                </div>
                <div className="mt-3 flex flex-col gap-3">
                  <div className="rounded-xl border border-brand/25 bg-brand/10 p-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-cream">Nuevos</p>
                      <p className="text-xs text-cream/60">
                        {numberFormatter.format(newVsRecurring.new.customersCount)} clientes ·{" "}
                        {numberFormatter.format(newVsRecurring.new.ordersCount)} pedidos
                      </p>
                    </div>
                    <div className="mt-2">
                      <MetricBar
                        label="Participación en pedidos"
                        value={`${numberFormatter.format(newVsRecurring.new.ordersPercentage)}%`}
                        percentage={newVsRecurring.new.ordersPercentage}
                      />
                    </div>
                    <p className="mt-2 text-xs text-cream/50">
                      Facturación AR$ {formatPrice(newVsRecurring.new.revenue)} (
                      {numberFormatter.format(newVsRecurring.new.revenuePercentage)}% del total)
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-cream">Recurrentes</p>
                      <p className="text-xs text-cream/60">
                        {numberFormatter.format(newVsRecurring.recurring.customersCount)} clientes ·{" "}
                        {numberFormatter.format(newVsRecurring.recurring.ordersCount)} pedidos
                      </p>
                    </div>
                    <div className="mt-2">
                      <MetricBar
                        label="Participación en pedidos"
                        value={`${numberFormatter.format(newVsRecurring.recurring.ordersPercentage)}%`}
                        percentage={newVsRecurring.recurring.ordersPercentage}
                        tone="emerald"
                      />
                    </div>
                    <p className="mt-2 text-xs text-cream/50">
                      Facturación AR$ {formatPrice(newVsRecurring.recurring.revenue)} (
                      {numberFormatter.format(newVsRecurring.recurring.revenuePercentage)}% del total)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </ReportChartShell>
    </div>
  );
}
