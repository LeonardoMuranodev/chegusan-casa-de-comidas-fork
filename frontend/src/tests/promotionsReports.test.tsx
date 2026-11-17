import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { PROMOTIONS_DASHBOARD_TABS } from '../components/admin/dashboard/dashboardTabs';
import PromotionsReportsSection from '../components/admin/dashboard/promotions/PromotionsReportsSection';
import PromotionsMoreUsedChart from '../components/admin/dashboard/promotions/PromotionsMoreUsedChart';
import PromotionsTopRevenueChart from '../components/admin/dashboard/promotions/PromotionsTopRevenueChart';
import PromotionsLeastUsedChart from '../components/admin/dashboard/promotions/PromotionsLeastUsedChart';
import PromotionsSalesImpactChart from '../components/admin/dashboard/promotions/PromotionsSalesImpactChart';
import {
  usePromotionsMoreUsed,
  usePromotionsLeastUsed,
  usePromotionsTopRevenue,
  usePromotionsSalesImpact,
} from '../services/reports/promotions';
import { useBranches } from '../services/branches';

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "1", rol: "administrador" } }),
}));

vi.mock('../services/reports/promotions', () => ({
  usePromotionsMoreUsed: vi.fn(),
  usePromotionsLeastUsed: vi.fn(),
  usePromotionsTopRevenue: vi.fn(),
  usePromotionsSalesImpact: vi.fn(),
}));

vi.mock('../services/branches', () => ({
  useBranches: vi.fn(),
}));

const mockedMoreUsed = vi.mocked(usePromotionsMoreUsed);
const mockedLeastUsed = vi.mocked(usePromotionsLeastUsed);
const mockedTopRevenue = vi.mocked(usePromotionsTopRevenue);
const mockedSalesImpact = vi.mocked(usePromotionsSalesImpact);
const mockedBranches = vi.mocked(useBranches);

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const mockBranchData = {
  data: [
    { id: 'b1', name: 'Sucursal Centro', street: 'San Martín', number: '123', city: 'Mendoza', phone: '123456' },
    { id: 'b2', name: 'Sucursal Godoy Cruz', street: 'Belgrano', number: '456', city: 'Godoy Cruz', phone: '654321' },
  ],
  pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
} as never;

describe('Reportes de Promociones en Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedBranches.mockReturnValue({ data: mockBranchData, isLoading: false } as never);
    mockedMoreUsed.mockReturnValue({
      data: {
        data: [{ promotionId: 'p1', name: '2x1 Muzza', type: 'two_for_one', ordersCount: 15, unitsUsed: 30 }],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      },
      isLoading: false,
      isError: false,
    } as never);
    mockedLeastUsed.mockReturnValue({
      data: {
        data: [{ promotionId: 'p2', name: 'Combo Familiar', type: 'combo', ordersCount: 0, unitsUsed: 0 }],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      },
      isLoading: false,
      isError: false,
    } as never);
    mockedTopRevenue.mockReturnValue({
      data: {
        data: [
          {
            promotionId: 'p1',
            name: '2x1 Muzza',
            type: 'two_for_one',
            ordersCount: 15,
            grossRevenue: 90000,
            discountTotal: 30000,
            netRevenue: 60000,
          },
        ],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      },
      isLoading: false,
      isError: false,
    } as never);
    mockedSalesImpact.mockReturnValue({
      data: {
        promotionId: null,
        promotionName: null,
        ordersCount: 20,
        grossTotal: 150000,
        discountTotal: 35000,
        netTotal: 115000,
        impactPercent: 23.3,
      },
      isLoading: false,
      isError: false,
    } as never);
  });

  it('registra las 4 pestañas requeridas en PROMOTIONS_DASHBOARD_TABS', () => {
    const tabIds = PROMOTIONS_DASHBOARD_TABS.map((t) => t.id);
    expect(tabIds).toEqual([
      'promociones-mas-utilizadas',
      'promociones-mayor-ingreso',
      'promociones-menos-elegidas',
      'promociones-impacto-ventas',
    ]);

    const labels = PROMOTIONS_DASHBOARD_TABS.map((t) => t.label);
    expect(labels).toContain('Más populares');
    expect(labels).toContain('Mayor ingreso');
    expect(labels).toContain('Menos elegidas');
    expect(labels).toContain('Impacto en ventas');
  });

  it('renderiza la sección PromotionsReportsSection con su encabezado y tabs', () => {
    renderWithQuery(<PromotionsReportsSection />);

    expect(screen.getByText('Reportes de promociones')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Más populares' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Mayor ingreso' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Menos elegidas' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Impacto en ventas' })).toBeInTheDocument();
  });

  it('PromotionsMoreUsedChart muestra descripción, selectores de sucursal y período', () => {
    renderWithQuery(<PromotionsMoreUsedChart />);

    expect(screen.getByText(/Promociones más utilizadas en/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Filtrar por sucursal/i)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /período de promociones más usadas/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Día' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semana' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mes' })).toBeInTheDocument();
    expect(mockedMoreUsed).toHaveBeenCalledWith(
      expect.objectContaining({
        period: 'month',
      }),
    );
  });

  it('PromotionsTopRevenueChart muestra descripción y llama a usePromotionsTopRevenue', () => {
    renderWithQuery(<PromotionsTopRevenueChart />);

    expect(screen.getByText(/Promociones con mayor facturación en/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Filtrar por sucursal/i)).toBeInTheDocument();
    expect(mockedTopRevenue).toHaveBeenCalledWith(
      expect.objectContaining({
        period: 'month',
      }),
    );
  });

  it('PromotionsLeastUsedChart muestra descripción y llama a usePromotionsLeastUsed', () => {
    renderWithQuery(<PromotionsLeastUsedChart />);

    expect(screen.getByText(/Promociones menos elegidas en/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Filtrar por sucursal/i)).toBeInTheDocument();
    expect(mockedLeastUsed).toHaveBeenCalledWith(
      expect.objectContaining({
        period: 'month',
      }),
    );
  });

  it('PromotionsSalesImpactChart muestra tarjetas KPI con métricas de impacto', () => {
    renderWithQuery(<PromotionsSalesImpactChart />);

    expect(screen.getByText('Pedidos con promo')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('Bruto')).toBeInTheDocument();
    expect(screen.getByText('Descuento')).toBeInTheDocument();
    expect(screen.getByText('Impacto')).toBeInTheDocument();
    expect(screen.getByText('23.3%')).toBeInTheDocument();
  });
});
