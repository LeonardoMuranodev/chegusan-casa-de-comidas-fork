import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  useOrderStatusTimes,
  type OrderStatusTimesResponse,
} from '../../../../services/reports/orders';
import { useAdminBranches } from '../../../../hooks/useAdminBranches';
import PeriodSelector, { periodDescription } from '../shared/PeriodSelector';
import ReportChartShell from '../shared/ReportChartShell';
import ReportSelect from '../shared/ReportSelect';
import { useReportPeriodParams } from '../shared/useReportPeriodParams';

export interface StageTimingRow {
  name: string;
  fullName: string;
  minutes: number;
  formatted: string;
  ordersCount: number;
}

const TOOLTIP_CONTENT_STYLE = {
  background: 'var(--color-ink-light)',
  border: '1px solid rgba(255,255,255,0.15)',
  borderRadius: 12,
  color: '#fff',
  fontSize: 12,
};

const toMinutes = (seconds: number) => Math.round((seconds / 60) * 10) / 10;

export function buildStageRows(
  data: OrderStatusTimesResponse | undefined,
): StageTimingRow[] {
  return (data?.scope.stages ?? []).map((stage) => ({
    name: `${stage.fromStatus} → ${stage.toStatus}`,
    fullName: `${stage.fromStatus} → ${stage.toStatus}`,
    minutes: toMinutes(stage.avgSeconds),
    formatted: stage.avgFormatted,
    ordersCount: stage.ordersCount,
  }));
}

function TimingTooltipFormatter(value: number, _name: string, props: { payload?: { formatted?: string } }) {
  return [props.payload?.formatted ?? `${value} min`, 'Promedio'];
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-40 grid place-items-center rounded-xl bg-white/5 border-1.5 border-cream/10 px-4">
      <p className="text-sm text-cream/50 text-center">{message}</p>
    </div>
  );
}

export default function OrderStatusTimesChart() {
  const { period, month, week, onPeriodChange, onMonthChange, onWeekChange } =
    useReportPeriodParams();
  const [branchId, setBranchId] = useState<string>('');

  const { data: branches } = useAdminBranches({ page: 1, limit: 100 });
  const branchOptions = branches?.data ?? [];

  const { data, isLoading, isError } = useOrderStatusTimes({
    branchId: branchId || undefined,
    period,
    month: period === 'day' ? undefined : month,
    week: period === 'week' ? week : undefined,
  });

  const stageRows = buildStageRows(data);
  const label = periodDescription(period, month, week);
  const selectedBranchName =
    branchOptions.find((branch) => branch.id === branchId)?.name ??
    (branchId ? data?.scope.branchName : undefined);
  const scopeName = selectedBranchName
    ? `sucursal ${selectedBranchName}`
    : 'todas las sucursales';
  const stageHeight = Math.max(180, stageRows.length * 42 + 32);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          Tiempos entre cambios de estado en{' '}
          <strong className="text-cream">{scopeName}</strong> en{' '}
          <strong className="text-cream">{label}</strong>
          {data ? ` (${data.scope.ordersCount} pedidos entregados).` : '.'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ReportSelect
            label="Sucursal"
            value={branchId}
            onChange={setBranchId}
            options={[
              { value: '', label: 'Todas las sucursales' },
              ...branchOptions.map((branch) => ({
                value: branch.id,
                label: branch.name,
              })),
            ]}
            ariaLabel="Filtrar tiempos por sucursal"
          />
          <PeriodSelector
            period={period}
            month={month}
            week={week}
            onPeriodChange={onPeriodChange}
            onMonthChange={onMonthChange}
            onWeekChange={onWeekChange}
            label="de tiempos de pedidos"
          />
        </div>
      </div>

      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={!data || data.scope.ordersCount === 0}
        emptyMessage={`No hay pedidos entregados en ${label}.`}
      >
        {data && (
          <section className="flex flex-col gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-cream">
                Promedio por cambio de estado
              </h3>
              <p className="text-xs text-cream/50">
                Duración entre estados consecutivos del flujo.
              </p>
            </div>
            {stageRows.length > 0 ? (
              <ResponsiveContainer width="100%" height={stageHeight}>
                <BarChart
                  data={stageRows}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.08)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 11 }}
                    tickFormatter={(value) => `${value} min`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={190}
                    tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={TOOLTIP_CONTENT_STYLE}
                    labelStyle={{ color: '#fff', fontWeight: 700 }}
                    formatter={TimingTooltipFormatter as never}
                  />
                  <Bar
                    dataKey="minutes"
                    name="Promedio"
                    fill="hsl(45 100% 50%)"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart
                message={`No hay transiciones registradas para ${scopeName} en ${label}.`}
              />
            )}
          </section>
        )}
      </ReportChartShell>
    </div>
  );
}
