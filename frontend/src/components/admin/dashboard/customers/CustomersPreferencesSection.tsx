import { useState } from "react";
import { useCustomersPreferences } from "../../../../services/reports/customers";
import { formatCurrency, formatNumber } from "../../../../utils/format";
import PeriodSelector, { periodDescription } from "../shared/PeriodSelector";
import ReportChartShell from "../shared/ReportChartShell";
import ReportSelect from "../shared/ReportSelect";
import { useReportBranchScope } from "../shared/useReportBranchScope";
import { useReportPeriodParams } from "../shared/useReportPeriodParams";
import CustomerMetricCard from "./CustomerMetricCard";

const LIMIT_OPTIONS = [
  { value: "5", label: "Top 5" },
  { value: "10", label: "Top 10" },
  { value: "20", label: "Top 20" },
];

function UnitsBar({ percentage }: { percentage: number }) {
  return (
    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
      <div
        className="h-full rounded-full bg-brand"
        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
      />
    </div>
  );
}

export default function CustomersPreferencesSection() {
  const { period, month, week, onPeriodChange, onMonthChange, onWeekChange } =
    useReportPeriodParams("clientes");
  const { branchLabel } = useReportBranchScope();
  const [limit, setLimit] = useState(10);

  const { data, isLoading, isError } = useCustomersPreferences({
    period,
    month: period === "day" ? undefined : month,
    week: period === "week" ? week : undefined,
    limit,
  });

  const label = periodDescription(period, month, week);
  const hasData = Boolean(data && data.totals.unitsSold > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Productos y categorías más elegidos por clientes registrados en{" "}
          <strong className="text-cream">{branchLabel}</strong> durante{" "}
          <strong className="text-cream">{label}</strong> (sin pedidos
          cancelados).
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ReportSelect
            label="Cantidad"
            ariaLabel="Seleccionar cantidad de preferencias"
            value={String(limit)}
            onChange={(value) => setLimit(Number(value))}
            options={LIMIT_OPTIONS}
          />
          <PeriodSelector
            period={period}
            month={month}
            week={week}
            onPeriodChange={onPeriodChange}
            onMonthChange={onMonthChange}
            onWeekChange={onWeekChange}
            label="de preferencias de clientes"
          />
        </div>
      </div>

      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={!hasData}
        emptyMessage={`No hay productos vendidos a clientes registrados en ${branchLabel} durante ${label}.`}
      >
        {data && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <CustomerMetricCard
                label="Unidades vendidas"
                value={String(data.totals.unitsSold)}
                hint="Sólo líneas de pedidos válidos"
              />
              <CustomerMetricCard
                label="Pedidos con productos"
                value={String(data.totals.ordersCount)}
              />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <div className="overflow-x-auto rounded-xl border border-cream/10">
                <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-white/5 text-[11px] uppercase tracking-wider text-cream/50">
                      <th className="px-3 py-3 font-bold">Producto</th>
                      <th className="px-3 py-3 font-bold">Categoría</th>
                      <th className="px-3 py-3 text-right font-bold">Unidades</th>
                      <th className="px-3 py-3 text-right font-bold">Pedidos</th>
                      <th className="px-3 py-3 text-right font-bold">Facturación</th>
                      <th className="px-3 py-3 font-bold">Participación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream/10">
                    {data.products.map((row) => (
                      <tr key={row.productId} className="text-cream/80">
                        <td className="px-3 py-3 font-bold text-cream">
                          {row.name}
                        </td>
                        <td className="px-3 py-3 text-xs text-cream/60">
                          {row.categoryName}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {row.unitsSold}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {row.ordersCount}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatCurrency(row.revenue)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <UnitsBar percentage={row.unitsPercentage} />
                            <span className="text-xs tabular-nums text-cream/60">
                              {formatNumber(row.unitsPercentage, 1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-xl border border-cream/10">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-white/5 text-[11px] uppercase tracking-wider text-cream/50">
                      <th className="px-3 py-3 font-bold">Categoría</th>
                      <th className="px-3 py-3 text-right font-bold">Unidades</th>
                      <th className="px-3 py-3 text-right font-bold">Pedidos</th>
                      <th className="px-3 py-3 text-right font-bold">Facturación</th>
                      <th className="px-3 py-3 font-bold">Participación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream/10">
                    {data.categories.map((row) => (
                      <tr
                        key={row.categoryId ?? "sin-categoria"}
                        className="text-cream/80"
                      >
                        <td className="px-3 py-3 font-bold text-cream">
                          {row.name}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {row.unitsSold}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {row.ordersCount}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatCurrency(row.revenue)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <UnitsBar percentage={row.unitsPercentage} />
                            <span className="text-xs tabular-nums text-cream/60">
                              {formatNumber(row.unitsPercentage, 1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </ReportChartShell>
    </div>
  );
}
