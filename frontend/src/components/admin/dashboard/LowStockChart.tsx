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
import { useAdminProducts } from "../../../services/adminProducts";
import StockBranchSelect from "./shared/StockBranchSelect";
import { useStockBranchSelection } from "./shared/useStockBranchSelection";
import { truncateName } from "../../../utils/format";

const THRESHOLDS = [5, 10, 20];

export default function LowStockChart() {
  const [threshold, setThreshold] = useState<number>(10);
  const { branchId, setBranchId, branchName, branches, ready, isRegional } =
    useStockBranchSelection();

  const { data, isLoading } = useAdminProducts(
    {
      page: 1,
      limit: 50,
      branchId: branchId || undefined,
      stockMax: threshold,
      sort: "stock",
      order: "asc",
    },
    { enabled: ready },
  );

  const rows =
    data?.data.map((product) => ({
      name: truncateName(product.name, 14),
      stock: product.stock,
    })) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Productos con menos de{" "}
          <strong className="text-cream">{threshold} u.</strong>
          {branchName ? (
            <>
              {" "}en <strong className="text-cream">{branchName}</strong>
            </>
          ) : null}
          , ordenados de menor a mayor.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {!isRegional && (
            <StockBranchSelect
              value={branchId}
              branches={branches}
              onChange={setBranchId}
            />
          )}
          <div
            className="flex items-center gap-1 rounded-full bg-white/10 border-1.5 border-cream/15 p-1"
            role="group"
            aria-label={`Umbral de stock bajo: ${threshold} unidades`}
          >
            {THRESHOLDS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === threshold}
                onClick={() => setThreshold(value)}
                className={[
                  "rounded-full px-3 py-1 text-xs font-bold transition-colors",
                  value === threshold
                    ? "bg-brand text-white shadow"
                    : "text-cream/70 hover:text-cream hover:bg-white/5",
                ].join(" ")}
              >
                {value}&nbsp;u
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
            Ningún producto con menos de {threshold} u.
            {branchName ? ` en ${branchName}` : ""}.
          </p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={rows}
            margin={{ top: 8, right: 8, left: -16, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.08)"
              vertical={false}
            />
            <XAxis
              dataKey="name"
              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }}
              interval={0}
              angle={-24}
              textAnchor="end"
              height={64}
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
            />
            <Bar
              dataKey="stock"
              name="Unidades"
              fill="hsl(45 100% 50%)"
              radius={[6, 6, 0, 0]}
              maxBarSize={40}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}