import { describe, it, expect } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useReportPeriodParams } from '../components/admin/dashboard/shared/useReportPeriodParams';
import { currentMonth } from '../components/admin/dashboard/shared/PeriodSelector';

const OTHER_MONTH = currentMonth() === '2026-09' ? '2026-10' : '2026-09';

function MonthConsumer({ name }: { name: string }) {
  const { month, onMonthChange } = useReportPeriodParams();
  return (
    <div>
      <span data-testid={`month-${name}`}>{month}</span>
      <button type="button" onClick={() => onMonthChange(OTHER_MONTH)}>
        Cambiar mes
      </button>
    </div>
  );
}

function Harness() {
  const [tab, setTab] = useState<'a' | 'b'>('a');
  return (
    <>
      <button type="button" onClick={() => setTab(tab === 'a' ? 'b' : 'a')}>
        Cambiar pestaña
      </button>
      {tab === 'a' ? <MonthConsumer name="a" /> : <MonthConsumer name="b" />}
    </>
  );
}

describe('useReportPeriodParams', () => {
  it('mantiene el mes elegido al desmontar y cambiar de pestaña', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('month-a')).toHaveTextContent(currentMonth());

    await user.click(screen.getByRole('button', { name: 'Cambiar mes' }));
    expect(screen.getByTestId('month-a')).toHaveTextContent(OTHER_MONTH);

    await user.click(screen.getByRole('button', { name: 'Cambiar pestaña' }));
    expect(screen.getByTestId('month-b')).toHaveTextContent(OTHER_MONTH);
  });
});
