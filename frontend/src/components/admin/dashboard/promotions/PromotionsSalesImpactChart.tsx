import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { usePromotionsSalesImpact } from '../../../../services/reports/promotions';
import { usePromotionsMoreUsed } from '../../../../services/reports/promotions';
import { useReportBranchScope } from '../shared/useReportBranchScope';
import { formatCurrency, formatCurrencyShort } from '../../../../utils/format';
import PeriodSelector, {
  currentMonth,
  currentWeek,
  periodDescription,
  type ReportPeriod,
} from '../shared/PeriodSelector';
import ReportChartShell from '../shared/ReportChartShell';
import ReportSelect from '../shared/ReportSelect';

export default function PromotionsSalesImpactChart() {
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState(currentWeek);
  const [promotionId, setPromotionId] = useState<string | undefined>();
  const {
    branches: branchOptions,
    branchId,
    setBranchId,
    isRegional,
    queryBranchId,
    branchLabel,
  } = useReportBranchScope();

  const { data: promosData } = usePromotionsMoreUsed({
    branchId: queryBranchId,
  });

  const { data: impact, isLoading, isError } = usePromotionsSalesImpact({
    branchId: queryBranchId,
    promotionId,
    period,
    month: period === 'day' ? undefined : month,
    week: period === 'week' ? week : undefined,
  });

  const rows = impact
    ? [
        {
          name: 'Facturación bruta',
          value: impact.grossTotal,
          label: 'Bruto',
        },
        {
          name: 'Descuento total',
          value: impact.discountTotal,
          label: 'Descuento',
        },
        {
          name: 'Facturación neta',
          value: impact.netTotal,
          label: 'Neto',
        },
      ]
    : [];

  const label = periodDescription(period, month, week);
  const promoName = impact?.promotionName ?? 'Todas las promociones';
  const promoLabel = impact?.promotionId ? ` — ${promoName}` : ' — Todas las promociones';
  const branchScopeLabel = ` en ${branchLabel}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream/60">
          {rows.length > 0 ? (
            <>
              Impacto en ventas <strong className="text-cream">{promoLabel}</strong>
              <strong className="text-cream">{branchScopeLabel}</strong> en{' '}
              <strong className="text-cream">{label}</strong>.
            </>
          ) : (
            <>
              Impacto en ventas <strong className="text-cream">{promoLabel}</strong>
              <strong className="text-cream">{branchScopeLabel}</strong> en{' '}
              <strong className="text-cream">{label}</strong>.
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
          <ReportSelect
            label="Promoción"
            value={promotionId ?? ''}
            onChange={(v) => setPromotionId(v || undefined)}
            options={[
              { value: '', label: 'Todas las promociones' },
              ...(promosData?.data ?? []).map((p) => ({ value: p.promotionId, label: p.name })),
            ]}
            ariaLabel="Seleccionar promoción para ver impacto en ventas"
          />
          <PeriodSelector
            period={period}
            month={month}
            week={week}
            onPeriodChange={setPeriod}
            onMonthChange={setMonth}
            onWeekChange={setWeek}
            label="de impacto en ventas"
          />
        </div>
      </div>
      <ReportChartShell
        isLoading={isLoading}
        isError={isError}
        isEmpty={rows.length === 0}
        emptyMessage={`No hay datos de impacto para ${label}.`}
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
              tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 11 }}
              tickFormatter={(value) => formatCurrencyShort(value)}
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
              formatter={(value, name) => [formatCurrency(Number(value)), name]}
            />
            <Bar
              dataKey="value"
              name="Monto"
              fill="hsl(45 100% 50%)"
              radius={[0, 6, 6, 0]}
              maxBarSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </ReportChartShell>
      {impact && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-4">
          <div className="rounded-xl bg-white/5 p-4 text-center border border-white/10">
            <p className="text-xs text-cream/60 mb-1">Pedidos con promo</p>
            <p className="font-bold text-cream text-lg">{impact.ordersCount}</p>
          </div>
          <div className="rounded-xl bg-white/5 p-4 text-center border border-white/10">
            <p className="text-xs text-cream/60 mb-1">Bruto</p>
            <p className="font-bold text-cream text-lg">{formatCurrency(impact.grossTotal)}</p>
          </div>
          <div className="rounded-xl bg-white/5 p-4 text-center border border-white/10">
            <p className="text-xs text-cream/60 mb-1">Descuento</p>
            <p className="font-bold text-brand text-lg">{formatCurrency(impact.discountTotal)}</p>
          </div>
          <div className="rounded-xl bg-white/5 p-4 text-center border border-white/10">
            <p className="text-xs text-cream/60 mb-1">Impacto</p>
            <p className="font-bold text-cream text-lg">{impact.impactPercent.toFixed(1)}%</p>
          </div>
        </div>
      )}
    </div>
  );
}
