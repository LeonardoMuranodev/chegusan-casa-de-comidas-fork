import { useState } from "react";
import { useTopCustomers } from "../../../../services/reports/customers";
import { formatPrice } from "../../../../utils/format";
import ReportChartShell from "../shared/ReportChartShell";
import ReportSelect from "../shared/ReportSelect";

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

const TOP_OPTIONS = [
  { value: "10", label: "Top 10" },
  { value: "20", label: "Top 20" },
];

export default function TopCustomersSection() {
  const [limit, setLimit] = useState<10 | 20>(10);
  const { data, isLoading, isError } = useTopCustomers({ limit });

  const rows = data?.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Ranking histórico por facturación. No aplica filtro de período ni
          incluye cancelados, invitados o administradores.
        </p>
        <ReportSelect
          label="Cantidad"
          ariaLabel="Seleccionar cantidad de clientes del ranking"
          value={String(limit)}
          onChange={(value) => setLimit(Number(value) === 20 ? 20 : 10)}
          options={TOP_OPTIONS}
        />
      </div>

      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage="Todavía no hay compras de clientes registrados."
      >
        <div className="flex flex-col gap-3">
          <div className="overflow-x-auto rounded-xl border border-cream/10">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-white/5 text-[11px] uppercase tracking-wider text-cream/50">
                  <th className="px-3 py-3 font-bold">#</th>
                  <th className="px-3 py-3 font-bold">Cliente</th>
                  <th className="px-3 py-3 font-bold">Email</th>
                  <th className="px-3 py-3 text-right font-bold">Pedidos</th>
                  <th className="px-3 py-3 text-right font-bold">Ticket prom.</th>
                  <th className="px-3 py-3 text-right font-bold">Gastado</th>
                  <th className="px-3 py-3 font-bold">Última compra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/10">
                {rows.map((row) => (
                  <tr key={row.userId} className="text-cream/80">
                    <td className="px-3 py-3 font-bold tabular-nums text-cream/50">
                      {row.rank}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-cream">{row.name}</p>
                    </td>
                    <td className="max-w-[220px] truncate px-3 py-3 text-xs text-cream/60">
                      {row.email}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {row.ordersCount}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      AR$ {formatPrice(row.averageTicket)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums text-brand">
                      AR$ {formatPrice(row.totalSpent)}
                    </td>
                    <td className="px-3 py-3 text-xs tabular-nums text-cream/60">
                      {formatDate(row.lastOrderDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data && (
            <p className="text-xs text-cream/50">
              {data.totals.customersCount} clientes con compras · AR${" "}
              {formatPrice(data.totals.revenue)} facturados en total.
            </p>
          )}
        </div>
      </ReportChartShell>
    </div>
  );
}
