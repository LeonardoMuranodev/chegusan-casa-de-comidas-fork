import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { DASHBOARD_TABS, BRANCH_DASHBOARD_TABS } from "../components/admin/dashboard/dashboardTabs";
import ReportSection from "../components/admin/dashboard/shared/ReportSection";
import SalesByBranchChart from "../components/admin/dashboard/branches/SalesByBranchChart";
import AttendedOrdersSection from "../components/admin/dashboard/branches/AttendedOrdersSection";
import {
  currentMonth,
  defaultWeekFor,
  monthLabel,
} from "../components/admin/dashboard/shared/PeriodSelector";
import {
  useAttendedOrders,
  useBranchSales,
} from "../services/reports/branches";

vi.mock("../services/reports/branches", () => ({
  useBranchSales: vi.fn(),
  useBranchProducts: vi.fn(),
  useAttendedOrders: vi.fn(),
}));

const mockedSales = vi.mocked(useBranchSales);
const mockedAttended = vi.mocked(useAttendedOrders);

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

describe("pestañas de reportes por sucursal", () => {
  it("registra las tres pestañas en su propia sección sin tocar la existente", () => {
    const ids = BRANCH_DASHBOARD_TABS.map((tab) => tab.id);

    expect(ids).toEqual([
      "sucursales-ventas",
      "sucursales-productos",
      "sucursales-atendidos",
    ]);

    const generalIds = DASHBOARD_TABS.map((tab) => tab.id);
    expect(generalIds).not.toContain("sucursales-ventas");
    expect(generalIds).toEqual([
      "stock-bajo",
      "sin-stock",
      "top-facturacion",
      "mas-vendidos",
      "menos-vendidos",
    ]);
  });
});

describe("helpers del selector de período compartido", () => {
  it("currentMonth devuelve YYYY-MM del mes actual", () => {
    expect(currentMonth()).toMatch(/^\d{4}-\d{2}$/);
  });

  it("monthLabel incluye año y mes en español", () => {
    const label = monthLabel(currentMonth());
    expect(label).toContain(String(new Date().getFullYear()));
  });

  it("defaultWeekFor cae dentro de 1..5", () => {
    expect(defaultWeekFor(currentMonth())).toBeGreaterThanOrEqual(1);
    expect(defaultWeekFor(currentMonth())).toBeLessThanOrEqual(5);
  });
});

describe("ReportSection", () => {
  const options = [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ];
  const content = {
    a: <span>contenido-a</span>,
    b: <span>contenido-b</span>,
  };

  function renderSection(initialEntry: string) {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <ReportSection
            title="Sección"
            tabsLabel="tabs"
            paramKey="tabX"
            options={options}
            content={content}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  }

  it("muestra la primera tab por defecto", () => {
    renderSection("/admin");
    expect(screen.getByText("contenido-a")).toBeInTheDocument();
  });

  it("respeta el query param", () => {
    renderSection("/admin?tabX=b");
    expect(screen.getByText("contenido-b")).toBeInTheDocument();
  });

  it("cae a la primera con param inválido", () => {
    renderSection("/admin?tabX=zzz");
    expect(screen.getByText("contenido-a")).toBeInTheDocument();
  });
});

describe("SalesByBranchChart", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra los totales cuando hay ventas", () => {
    mockedSales.mockReturnValue({
      data: {
        data: [
          { branchId: "b1", branchName: "Centro", ordersCount: 2, revenue: 2500, averageTicket: 1250 },
        ],
        totals: { ordersCount: 2, revenue: 2500 },
      },
      isLoading: false,
    } as never);

    renderWithQuery(<SalesByBranchChart />);

    expect(screen.getByText(/2 pedidos/)).toBeInTheDocument();
  });

  it("muestra estado vacío sin ventas", () => {
    mockedSales.mockReturnValue({
      data: { data: [], totals: { ordersCount: 0, revenue: 0 } },
      isLoading: false,
    } as never);

    renderWithQuery(<SalesByBranchChart />);

    expect(screen.getByText(/No hay ventas registradas/)).toBeInTheDocument();
  });

  it("distingue un error del backend del estado vacío", () => {
    mockedSales.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    } as never);

    renderWithQuery(<SalesByBranchChart />);

    expect(screen.getByText(/No se pudo cargar el reporte/)).toBeInTheDocument();
  });
});

describe("AttendedOrdersSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra el total de atendidos", () => {
    mockedAttended.mockReturnValue({
      data: {
        data: [{ branchId: "b1", branchName: "Centro", attendedCount: 3 }],
        total: 3,
      },
      isLoading: false,
    } as never);

    renderWithQuery(<AttendedOrdersSection />);

    expect(screen.getByText("3", { exact: true })).toBeInTheDocument();
  });

  it("muestra estado vacío sin entregados", () => {
    mockedAttended.mockReturnValue({
      data: { data: [], total: 0 },
      isLoading: false,
    } as never);

    renderWithQuery(<AttendedOrdersSection />);

    expect(screen.getByText(/no hay pedidos entregados/i)).toBeInTheDocument();
  });
});
