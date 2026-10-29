import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useOrdersByBranch } from '../../../../services/reports/orders';
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
  type ReportPeriod,
} from '../shared/PeriodSelector';
import ReportChartShell from '../shared/ReportChartShell';

function truncateName(name: string) {
  return name.length > 18 ? `${name.slice(0, 18)}…` : name;
}

export default function OrdersByBranchChart() {
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);

  const { data, isLoading, isError } = useOrdersByBranch({
    period,
    month: period === 'day' ? undefined : month,
    week: period === 'week' ? week : undefined,
  });

  const rows = (data?.data ?? []).map((item: any) => ({
    name: truncateName(item.branchName),
    fullName: item.branchName,
    orders: item.ordersCount,
    revenue: item.revenue,
    ticket: item.averageTicket,
  }));
  const label = periodDescription(period, month, week);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {rows.length > 0 ? (
            <>
              Pedidos por sucursal en <strong className="text-cream">{label}</strong> (no cancelados)
            </>
          ) : (
            <>Pedidos por sucursal en <strong className="text-cream">{label}</strong>.</>
          )}
        </p>
        <PeriodSelector
          period={period}
          month={month}
          week={week}
          onPeriodChange={setPeriod}
          onMonthChange={setMonth}
          onWeekChange={setWeek}
          label="de pedidos por sucursal"
        />
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage={`No hay pedidos en ${label}.`}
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
              width={150}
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
              formatter={(value, name) => [`${value ?? 0} pedidos`, name]}
            />
            <Bar dataKey="orders" name="Pedidos" fill="hsl(45 100% 50%)" radius={[0, 6, 6, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </ReportChartShell>
    </div>
  );
}