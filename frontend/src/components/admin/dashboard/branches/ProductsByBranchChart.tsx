import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useBranchProducts } from "../../../../services/reports/branches";
import { useReportBranchScope } from "../shared/useReportBranchScope";
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
  type ReportPeriod,
} from "../shared/PeriodSelector";
import ReportChartShell from "../shared/ReportChartShell";
import ReportSelect from "../shared/ReportSelect";
import { truncateName } from "../../../../utils/format";

const PAGE_LIMIT = 8;

interface CompareRow {
  branch: string;
  product: string;
}

/**
 * Tick del eje Y en modo comparativa: dos renglones (sucursal arriba,
 * producto abajo) en lugar del texto combinado truncado.
 */
function CompareTick(props: { x?: number | string; y?: number | string; index?: number; rows?: CompareRow[] }) {
  const { x, y, index, rows = [] } = props;
  const row = typeof index === "number" ? rows[index] : undefined;
  if (!row) return <g />;
  const numX = typeof x === "number" ? x : 0;
  const numY = typeof y === "number" ? y : 0;
  return (
    <text x={numX} y={numY} textAnchor="end" fill="rgba(255,255,255,0.7)" fontSize={11}>
      <tspan x={numX} dy="-0.35em">{truncateName(row.branch, 20)}</tspan>
      <tspan x={numX} dy="1.25em">{truncateName(row.product, 20)}</tspan>
    </text>
  );
}

export default function ProductsByBranchChart() {
  const [mode, setMode] = useState<"branch" | "compare">("branch");
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);

  const {
    branches: branchOptions,
    setBranchId,
    isRegional,
    queryBranchId,
  } = useReportBranchScope();
  const resolvedMode = isRegional ? "branch" : mode;
  const effectiveBranchId =
    resolvedMode === "branch" ? queryBranchId ?? branchOptions[0]?.id : undefined;

  const { data, isLoading, isError } = useBranchProducts({
    branchId: effectiveBranchId,
    page: 1,
    limit: PAGE_LIMIT,
    period,
    month: period === "day" ? undefined : month,
    week: period === "week" ? week : undefined,
  });

  const rows = (data?.data ?? []).map((item) => ({
    name:
      resolvedMode === "compare"
        ? `${item.branchName} · ${item.productName}`
        : truncateName(item.productName, 22),
    branch: item.branchName,
    product: item.productName,
    unitsSold: item.unitsSold,
    revenue: item.revenue,
  }));
  const label = periodDescription(period, month, week);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {resolvedMode === "branch" ? (
            <>
              Productos más vendidos por unidades en{" "}
              <strong className="text-cream">
                {branchOptions.find((b) => b.id === effectiveBranchId)?.name ?? "la sucursal"}
              </strong>{" "}
              en {label} (sin pedidos cancelados).
            </>
          ) : (
            <>
              Comparativa sucursal × producto en {label}: unidades vendidas por cada
              combinación con ventas (sin pedidos cancelados).
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!isRegional && (
            <div
              className="flex items-center gap-1 rounded-full bg-white/10 border-1.5 border-cream/15 p-1"
              role="group"
              aria-label="Modo de productos por sucursal"
            >
              {(
                [
                  { id: "branch", label: "Por sucursal" },
                  { id: "compare", label: "Comparativa" },
                ] as const
              ).map(({ id, label: modeLabel }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === mode}
                  onClick={() => setMode(id)}
                  className={[
                    "rounded-full px-3 py-1 text-xs font-bold transition-colors",
                    id === mode
                      ? "bg-brand text-white shadow"
                      : "text-cream/70 hover:text-cream hover:bg-white/5",
                  ].join(" ")}
                >
                  {modeLabel}
                </button>
              ))}
            </div>
          )}
          {resolvedMode === "branch" && !isRegional && (
            <ReportSelect
              label="Sucursal"
              ariaLabel="Seleccionar sucursal de productos vendidos"
              value={effectiveBranchId ?? ""}
              onChange={setBranchId}
              options={branchOptions.map((option) => ({ value: option.id, label: option.name }))}
            />
          )}
          <PeriodSelector
            period={period}
            month={month}
            week={week}
            onPeriodChange={setPeriod}
            onMonthChange={setMonth}
            onWeekChange={setWeek}
            label="de productos por sucursal"
          />
        </div>
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage={`No hay ventas registradas en ${label}${resolvedMode === "branch" ? " para esta sucursal." : "."}`}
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
              width={100}
              tick={
                resolvedMode === "compare" ? (
                  <CompareTick rows={rows} />
                ) : (
                  { fill: "rgba(255,255,255,0.7)", fontSize: 11 }
                )
              }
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
                name === "Unidades" ? [`${value ?? 0} ud`, name] : [value ?? 0, name]
              }
            />
            <Bar
              dataKey="unitsSold"
              name="Unidades"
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
