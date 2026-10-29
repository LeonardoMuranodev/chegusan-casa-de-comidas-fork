import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useBestSellingProducts } from "../../../services/reports";
import { buildUnitsRankingRows } from "./unitsRankingShared";

export default function BestSellingChart() {
  const { data, isLoading } = useBestSellingProducts();
  const rows = buildUnitsRankingRows(data);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-cream/60">
            {rows.length > 0 ? (
              <>
                {rows.length} productos con más unidades vendidas (sin pedidos cancelados),
                ordenados de mayor a menor. No es lo mismo que la facturación: acá cuenta cuántas
                unidades se vendieron, no cuánto dinero dejaron.
              </>
            ) : (
              <>Productos ordenados por unidades vendidas (sin pedidos cancelados).</>
            )}
      </p>
      {isLoading ? (
        <div className="h-64 rounded-xl bg-white/5 border-1.5 border-cream/10 animate-pulse" />
      ) : rows.length === 0 ? (
        <div className="h-64 grid place-items-center rounded-xl bg-white/5 border-1.5 border-cream/10 px-4">
          <p className="text-sm text-cream/50 text-center">
            Todavía no hay ventas registradas.
          </p>
        </div>
      ) : (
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
      )}
    </div>
  );
}
