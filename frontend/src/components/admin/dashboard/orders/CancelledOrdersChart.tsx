import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TooltipContentProps } from 'recharts';
import { useCancelledOrders } from '../../../../services/reports/orders';
import PeriodSelector, { periodDescription } from '../shared/PeriodSelector';
import ReportChartShell from '../shared/ReportChartShell';
import { useReportPeriodParams } from '../shared/useReportPeriodParams';
import { formatCurrency, formatDate, truncateName } from '../../../../utils/format';

interface CancelledRow {
  name: string;
  shortId: string;
  branchName: string;
  total: number;
  date: string;
  reason: string;
}

function CancelledTooltip({
  active,
  payload,
}: Partial<TooltipContentProps<number, string>>) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as CancelledRow;
  return (
    <div className="max-w-70 rounded-xl border border-white/15 bg-ink-light px-3 py-2 text-xs text-white shadow-xl">
      <p className="font-bold">
        {row.branchName} #{row.shortId}
      </p>
      <p className="mt-1 text-cream/70">Fecha: {formatDate(row.date)}</p>
      <p className="text-cream/70">Total: {formatCurrency(row.total)}</p>
      <p className="mt-1 whitespace-pre-line">
        <span className="font-bold">Motivo:</span> {row.reason}
      </p>
    </div>
  );
}

export default function CancelledOrdersChart() {
  const { period, month, week, onPeriodChange, onMonthChange, onWeekChange } =
    useReportPeriodParams();
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useCancelledOrders({
    period,
    month: period === 'day' ? undefined : month,
    week: period === 'week' ? week : undefined,
    page,
    limit: 10,
  });

  const rows: CancelledRow[] = (data?.data ?? []).map((item) => ({
    name: `${truncateName(item.branchName, 20)} #${item.orderId.slice(0, 8)}`,
    shortId: item.orderId.slice(0, 8).toUpperCase(),
    branchName: item.branchName,
    total: item.total,
    date: item.date,
    reason: item.cancellationReason,
  }));
  const label = periodDescription(period, month, week);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {rows.length > 0 ? (
            <>
              Pedidos cancelados en <strong className="text-cream">{label}</strong> ({data?.pagination.total ?? 0} total)
            </>
          ) : (
            <>Pedidos cancelados en <strong className="text-cream">{label}</strong>.</>
          )}
        </p>
        <PeriodSelector
          period={period}
          month={month}
          week={week}
          onPeriodChange={onPeriodChange}
          onMonthChange={onMonthChange}
          onWeekChange={onWeekChange}
          label="de pedidos cancelados"
        />
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage={`No hay pedidos cancelados en ${label}.`}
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
              tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 11 }}
              tickFormatter={(value) => String(value)}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={180}
              tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              content={<CancelledTooltip />}
            />
            <Bar dataKey="total" name="Total" fill="hsl(45 100% 50%)" radius={[0, 6, 6, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </ReportChartShell>

      {rows.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-cream/50">
            Detalle de cancelaciones
          </h3>
          <div className="overflow-x-auto rounded-xl border border-cream/10">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-white/5 text-[11px] uppercase tracking-wider text-cream/50">
                  <th className="px-3 py-3 font-bold">Pedido</th>
                  <th className="px-3 py-3 font-bold">Sucursal</th>
                  <th className="px-3 py-3 font-bold">Fecha</th>
                  <th className="px-3 py-3 text-right font-bold">Total</th>
                  <th className="px-3 py-3 font-bold">Motivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/10">
                {rows.map((row) => (
                  <tr key={`${row.shortId}-${row.date}`} className="text-cream/80">
                    <td className="px-3 py-3 font-bold tabular-nums text-cream">
                      #{row.shortId}
                    </td>
                    <td className="px-3 py-3">{row.branchName}</td>
                    <td className="px-3 py-3 text-xs tabular-nums text-cream/60">
                      {formatDate(row.date)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums text-brand">
                      {formatCurrency(row.total)}
                    </td>
                    <td className="px-3 py-3 text-xs text-cream/70">
                      {row.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(data && data.pagination.totalPages > 1) && (
        <div className="flex justify-center gap-2 mt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg bg-white/10 text-cream hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Anterior
          </button>
          <span className="flex items-center px-4 text-sm text-cream/70">
            Página {page} de {data.pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
            disabled={page === data.pagination.totalPages}
            className="px-4 py-2 rounded-lg bg-white/10 text-cream hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}
