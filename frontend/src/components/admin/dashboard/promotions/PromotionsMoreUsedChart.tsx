import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { usePromotionsMoreUsed } from '../../../../services/reports/promotions';
import { useReportBranchScope } from '../shared/useReportBranchScope';
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
  type ReportPeriod,
} from '../shared/PeriodSelector';
import ReportChartShell from '../shared/ReportChartShell';
import ReportSelect from '../shared/ReportSelect';
import { truncateName } from '../../../../utils/format';

export default function PromotionsMoreUsedChart() {
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);
  const {
    branches: branchOptions,
    branchId,
    setBranchId,
    isRegional,
    queryBranchId,
    branchLabel,
  } = useReportBranchScope();

  const { data, isLoading, isError } = usePromotionsMoreUsed({
    branchId: queryBranchId,
    period,
    month: period === 'day' ? undefined : month,
    week: period === 'week' ? week : undefined,
  });

  const rows = (data?.data ?? []).map((item) => ({
    name: truncateName(item.name, 20),
    fullName: item.name,
    type: item.type,
    ordersCount: item.ordersCount,
    unitsUsed: item.unitsUsed,
  }));
  const label = periodDescription(period, month, week);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {rows.length > 0 ? (
            <>
              Promociones más utilizadas en{' '}
              <strong className="text-cream">
                {branchLabel}
              </strong>{' '}
              en <strong className="text-cream">{label}</strong> (sin pedidos cancelados).
            </>
          ) : (
            <>
              Promociones más utilizadas en{' '}
              <strong className="text-cream">
                {branchLabel}
              </strong>{' '}
              en <strong className="text-cream">{label}</strong>.
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!isRegional && (
            <ReportSelect
              label="Sucursal"
              value={branchId}
              onChange={setBranchId}
              options={[
                { value: '', label: 'Todas las sucursales' },
                ...branchOptions.map((b) => ({ value: b.id, label: b.name })),
              ]}
              ariaLabel="Filtrar por sucursal"
            />
          )}
          <PeriodSelector
            period={period}
            month={month}
            week={week}
            onPeriodChange={setPeriod}
            onMonthChange={setMonth}
            onWeekChange={setWeek}
            label="de promociones más usadas"
          />
        </div>
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage={`No hay promociones usadas en ${label}.`}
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
              formatter={(value, name, props) => {
                const units = (props?.payload as { unitsUsed?: number } | undefined)?.unitsUsed ?? 0;
                if (name === 'Pedidos')
                  return [`${value ?? 0} pedidos (${units} uds)`, name];
                return [`${value ?? 0}`, name];
              }}
            />
            <Bar
              dataKey="ordersCount"
              name="Pedidos"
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
