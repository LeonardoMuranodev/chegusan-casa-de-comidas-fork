import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OrderStatusTimesChart, {
  buildStageRows,
} from '../components/admin/dashboard/orders/OrderStatusTimesChart';
import AvgDeliveryTimeChart, {
  buildBranchRows,
} from '../components/admin/dashboard/orders/AvgDeliveryTimeChart';
import { useOrderStatusTimes } from '../services/reports/orders';
import { useBranches } from '../services/branches';
import type { OrderStatusTimesResponse } from '../services/reports/orders';

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "1", rol: "administrador" } }),
}));

vi.mock('../services/reports/orders', async () => {
  const actual = await vi.importActual<
    typeof import('../services/reports/orders')
  >('../services/reports/orders');
  return { ...actual, useOrderStatusTimes: vi.fn() };
});

vi.mock('../services/branches', () => ({
  useBranches: vi.fn(),
}));

const mockedUseOrderStatusTimes = vi.mocked(useOrderStatusTimes);
const mockedUseBranches = vi.mocked(useBranches);

const average = (
  avgSeconds: number,
  avgFormatted: string,
  ordersCount: number,
) => ({
  avgSeconds,
  avgMinutes: Math.round((avgSeconds / 60) * 10) / 10,
  avgFormatted,
  ordersCount,
});

const DATA: OrderStatusTimesResponse = {
  scope: {
    branchId: null,
    branchName: 'Todas las sucursales',
    ordersCount: 2,
    stages: [
      {
        fromStatus: 'Confirmado',
        toStatus: 'En preparación',
        ...average(600, '10m 0s', 2),
      },
      {
        fromStatus: 'En camino',
        toStatus: 'Entregado',
        ...average(1200, '20m 0s', 2),
      },
    ],
    confirmedToDelivered: average(4500, '1h 15m 0s', 2),
  },
  branches: [
    {
      branchId: 'branch-b',
      branchName: 'Sucursal B',
      ordersCount: 1,
      confirmedToDelivered: average(6000, '1h 40m 0s', 1),
    },
    {
      branchId: 'branch-a',
      branchName: 'Sucursal A',
      ordersCount: 1,
      confirmedToDelivered: average(3000, '50m 0s', 1),
    },
  ],
  totals: {
    branchName: 'Todas las sucursales',
    ordersCount: 2,
    confirmedToDelivered: average(4500, '1h 15m 0s', 2),
  },
};

const EMPTY_DATA: OrderStatusTimesResponse = {
  scope: {
    branchId: null,
    branchName: 'Todas las sucursales',
    ordersCount: 0,
    stages: [],
    confirmedToDelivered: average(0, '0m 0s', 0),
  },
  branches: [],
  totals: {
    branchName: 'Todas las sucursales',
    ordersCount: 0,
    confirmedToDelivered: average(0, '0m 0s', 0),
  },
};

const renderChart = () =>
  render(
    <MemoryRouter>
      <OrderStatusTimesChart />
    </MemoryRouter>,
  );

const renderDeliveryChart = () =>
  render(
    <MemoryRouter>
      <AvgDeliveryTimeChart />
    </MemoryRouter>,
  );

describe('OrderStatusTimesChart', () => {
  beforeEach(() => {
    mockedUseOrderStatusTimes.mockReturnValue({
      data: DATA,
      isLoading: false,
      isError: false,
    } as never);
    mockedUseBranches.mockReturnValue({
      data: {
        data: [
          { id: 'branch-a', name: 'Sucursal A' },
          { id: 'branch-b', name: 'Sucursal B' },
        ],
      },
    } as never);
  });

  it('muestra solo el gráfico de etapas, sin tarjetas ni comparativa por sucursal', () => {
    renderChart();

    expect(
      screen.getByText('Promedio por cambio de estado'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Confirmado → Entregado'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Pedidos medidos')).not.toBeInTheDocument();
    expect(screen.queryByText('Sucursal más lenta')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Confirmado → Entregado por sucursal'),
    ).not.toBeInTheDocument();
  });

  it('normaliza las etapas para el gráfico horizontal', () => {
    const stages = buildStageRows(DATA);
    expect(stages[0]).toMatchObject({
      name: 'Confirmado → En preparación',
      minutes: 10,
      formatted: '10m 0s',
      ordersCount: 2,
    });
  });

  it('muestra el estado vacío cuando no hay pedidos entregados', () => {
    mockedUseOrderStatusTimes.mockReturnValue({
      data: EMPTY_DATA,
      isLoading: false,
      isError: false,
    } as never);

    renderChart();

    expect(
      screen.getByText(/No hay pedidos entregados en/),
    ).toBeInTheDocument();
  });

  it('muestra el error del reporte', () => {
    mockedUseOrderStatusTimes.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    } as never);

    renderChart();

    expect(
      screen.getByText(/No se pudo cargar el reporte/),
    ).toBeInTheDocument();
  });
});

describe('AvgDeliveryTimeChart', () => {
  beforeEach(() => {
    mockedUseOrderStatusTimes.mockReturnValue({
      data: DATA,
      isLoading: false,
      isError: false,
    } as never);
  });

  it('muestra la comparativa Confirmado → Entregado por sucursal', () => {
    renderDeliveryChart();

    expect(
      screen.getByText('Confirmado → Entregado por sucursal'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Tiempo promedio de entrega por sucursal/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Promedio por cambio de estado'),
    ).not.toBeInTheDocument();
  });

  it('normaliza el total y las sucursales para el gráfico', () => {
    const branches = buildBranchRows(DATA);
    expect(branches[0]).toMatchObject({
      name: 'Todas las sucursales',
      isTotal: true,
      minutes: 75,
    });
    expect(branches[1]).toMatchObject({
      name: 'Sucursal B',
      isTotal: false,
      minutes: 100,
    });
  });

  it('muestra el estado vacío cuando no hay pedidos entregados', () => {
    mockedUseOrderStatusTimes.mockReturnValue({
      data: EMPTY_DATA,
      isLoading: false,
      isError: false,
    } as never);

    renderDeliveryChart();

    expect(
      screen.getByText(/No hay pedidos entregados en/),
    ).toBeInTheDocument();
  });
});
