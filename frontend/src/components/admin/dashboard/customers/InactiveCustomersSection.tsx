import { useState } from "react";
import { useInactiveCustomers } from "../../../../services/reports/customers";
import { formatPrice } from "../../../../utils/format";
import ReportChartShell from "../shared/ReportChartShell";
import ReportSelect from "../shared/ReportSelect";
import CustomerMetricCard from "./CustomerMetricCard";

const DAYS_OPTIONS = [
  { value: "15", label: "15 días" },
  { value: "30", label: "30 días" },
  { value: "60", label: "60 días" },
];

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

export default function InactiveCustomersSection() {
  const [days, setDays] = useState(15);
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useInactiveCustomers({
    days,
    page,
    limit: 10,
  });

  const rows = data?.data ?? [];
  const totalPages = data?.pagination.totalPages ?? 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Clientes sin compras válidas hace más de{" "}
          <strong className="text-cream">{days} días</strong>. Incluye cuentas
          que nunca compraron.
        </p>
        <ReportSelect
          label="Inactividad"
          ariaLabel="Seleccionar días de inactividad"
          value={String(days)}
          onChange={(value) => {
            setDays(Number(value));
            setPage(1);
          }}
          options={DAYS_OPTIONS}
        />
      </div>

      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={!data || data.summary.inactiveCount === 0}
        emptyMessage={`No hay clientes inactivos hace más de ${days} días.`}
      >
        {data && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <CustomerMetricCard
                label="Inactivos"
                value={String(data.summary.inactiveCount)}
                hint={`de ${data.summary.totalCustomers} clientes`}
              />
              <CustomerMetricCard
                label="Con historial de compras"
                value={String(data.summary.withHistory)}
                hint="Compraron alguna vez"
              />
              <CustomerMetricCard
                label="Nunca compraron"
                value={String(data.summary.neverPurchased)}
                hint="Cuentas sin pedidos"
              />
              <CustomerMetricCard
                label="Ventana"
                value={`${days} días`}
                hint="Sin compras válidas"
              />
            </div>

            <div className="overflow-x-auto rounded-xl border border-cream/10">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-white/5 text-[11px] uppercase tracking-wider text-cream/50">
                    <th className="px-3 py-3 font-bold">Cliente</th>
                    <th className="px-3 py-3 font-bold">Email</th>
                    <th className="px-3 py-3 font-bold">Registro</th>
                    <th className="px-3 py-3 font-bold">Última compra</th>
                    <th className="px-3 py-3 text-right font-bold">Días inactivo</th>
                    <th className="px-3 py-3 text-right font-bold">Pedidos</th>
                    <th className="px-3 py-3 text-right font-bold">Gastado</th>
                    <th className="px-3 py-3 font-bold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream/10">
                  {rows.map((row) => (
                    <tr key={row.userId} className="text-cream/80">
                      <td className="px-3 py-3 font-bold text-cream">
                        {row.name}
                      </td>
                      <td className="max-w-[220px] truncate px-3 py-3 text-xs text-cream/60">
                        {row.email}
                      </td>
                      <td className="px-3 py-3 text-xs tabular-nums text-cream/60">
                        {formatDate(row.registeredAt)}
                      </td>
                      <td className="px-3 py-3 text-xs tabular-nums text-cream/60">
                        {row.neverPurchased
                          ? "Nunca compró"
                          : formatDate(row.lastOrderDate)}
                      </td>
                      <td className="px-3 py-3 text-right font-bold tabular-nums text-cream">
                        {row.daysInactive}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {row.ordersCount}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        AR$ {formatPrice(row.totalSpent)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={[
                            "inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold",
                            row.neverPurchased
                              ? "border-amber-400/20 bg-amber-400/10 text-amber-300"
                              : "border-cream/15 bg-white/5 text-cream/60",
                          ].join(" ")}
                        >
                          {row.neverPurchased ? "Sin compras" : "Con historial"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page === 1}
                  className="rounded-lg bg-white/10 px-4 py-2 text-sm text-cream transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Anterior
                </button>
                <span className="px-3 text-sm tabular-nums text-cream/70">
                  Página {page} de {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={page >= totalPages}
                  className="rounded-lg bg-white/10 px-4 py-2 text-sm text-cream transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Siguiente
                </button>
              </div>
            )}
          </div>
        )}
      </ReportChartShell>
    </div>
  );
}
