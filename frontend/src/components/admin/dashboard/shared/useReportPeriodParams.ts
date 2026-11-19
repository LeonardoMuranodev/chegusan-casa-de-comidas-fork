import { useSearchParams } from 'react-router-dom';
import {
  currentMonth,
  currentWeek,
  type ReportPeriod,
} from './PeriodSelector';

const PERIODS: ReportPeriod[] = ['day', 'week', 'month'];

const isPeriod = (value: string | null): value is ReportPeriod =>
  value !== null && PERIODS.includes(value as ReportPeriod);

const isMonth = (value: string | null): value is string =>
  value !== null && /^\d{4}-\d{2}$/.test(value);

const isWeek = (value: string | null): value is string =>
  value !== null && /^[1-5]$/.test(value);

/**
 * Período compartido por los reportes de una misma sección.
 *
 * Vive en la URL para que no se reinicie al cambiar de pestaña: los tabs
 * desmontan el gráfico activo, pero los parámetros siguen en la query string.
 */
export function useReportPeriodParams(prefix = 'pedidos') {
  const [searchParams, setSearchParams] = useSearchParams();

  const periodParam = searchParams.get(`${prefix}Period`);
  const monthParam = searchParams.get(`${prefix}Month`);
  const weekParam = searchParams.get(`${prefix}Week`);

  const period = isPeriod(periodParam) ? periodParam : 'month';
  const month = isMonth(monthParam) ? monthParam : currentMonth();
  const week = isWeek(weekParam) ? Number(weekParam) : currentWeek();

  const setParam = (key: string, value: string | null) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value === null) next.delete(key);
      else next.set(key, value);
      return next;
    });
  };

  const onPeriodChange = (nextPeriod: ReportPeriod) => {
    setParam(`${prefix}Period`, nextPeriod === 'month' ? null : nextPeriod);
  };

  const onMonthChange = (nextMonth: string) => {
    setParam(
      `${prefix}Month`,
      nextMonth === currentMonth() ? null : nextMonth,
    );
  };

  const onWeekChange = (nextWeek: number) => {
    setParam(`${prefix}Week`, nextWeek === currentWeek() ? null : String(nextWeek));
  };

  return {
    period,
    month,
    week,
    onPeriodChange,
    onMonthChange,
    onWeekChange,
  };
}
