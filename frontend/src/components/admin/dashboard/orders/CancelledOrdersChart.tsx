import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCancelledOrders } from '../../../../services/reports/orders';
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
  type ReportPeriod,
} from '../shared/PeriodSelector';
import ReportChartShell from '../shared/ReportChartShell';

function truncateName(name: string) {
  return name.length > 20 ? `${name.slice(0, 20)}…` : name;
}

export default function CancelledOrdersChart() {
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useCancelledOrders({
    period,
    month: period === 'day' ? undefined : month,
    week: period === 'week' ? week : undefined,
    page,
    limit: 10,
  });

  const rows = (data?.data ?? []).map((item: any) => ({
    name: `${truncateName(item.branchName)} #${item.orderId.slice(0, 8)}`,
    fullName: item.branchName,
    total: item.total,
    date: item.date,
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
          onPeriodChange={setPeriod}
          onMonthChange={setMonth}
          onWeekChange={setWeek}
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
              contentStyle={{
                background: 'var(--color-ink-light)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 12,
                color: '#fff',
                fontSize: 12,
              }}
              labelStyle={{ color: '#fff', fontWeight: 700 }}
              formatter={(value, name) => [`$${value ?? 0}`, name]}
            />
            <Bar dataKey="total" name="Total" fill="hsl(45 100% 50%)" radius={[0, 6, 6, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </ReportChartShell>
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