import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import OrdersByDayChart from "../components/admin/dashboard/orders/OrdersByDayChart";
import OrdersByStatusChart from "../components/admin/dashboard/orders/OrdersByStatusChart";
import CancelledOrdersChart from "../components/admin/dashboard/orders/CancelledOrdersChart";
import { ORDERS_DASHBOARD_TABS } from "../components/admin/dashboard/dashboardTabs";
import {
  buildOrdersByDayRows,
  buildOrdersByStatusRows,
} from "../components/admin/dashboard/orders/ordersChartsShared";
import {
  useCancelledOrders,
  useOrdersByDay,
  useOrdersByStatus,
} from "../services/reports/orders";

vi.mock("../services/reports/orders", () => ({
  useOrdersByDay: vi.fn(),
  useOrdersByStatus: vi.fn(),
  useCancelledOrders: vi.fn(),
}));

const mockedByDay = vi.mocked(useOrdersByDay);
const mockedByStatus = vi.mocked(useOrdersByStatus);
const mockedCancelled = vi.mocked(useCancelledOrders);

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

const dayResponse = {
  data: [
    { date: "2025-01-05", ordersCount: 3 },
    { date: "2025-01-06", ordersCount: 0 },
  ],
  totals: { ordersCount: 3, days: 2 },
};

const statusResponse = {
  data: [
    {
      status: "Pizza con ingredientes extra larga",
      count: 4,
      percentage: 40,
    },
  ],
  totals: { ordersCount: 10 },
};

describe("reportes de pedidos por día y por estado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedByDay.mockReturnValue({
      data: dayResponse,
      isLoading: false,
      isError: false,
    } as never);
    mockedByStatus.mockReturnValue({
      data: statusResponse,
      isLoading: false,
      isError: false,
    } as never);
    mockedCancelled.mockReturnValue({
      data: {
        data: [
          {
            orderId: "abcdef12-3456-7890-abcd-ef1234567890",
            date: "2025-01-05T12:00:00.000Z",
            branchName: "Sucursal Centro",
            total: 1500,
            cancellationReason: "El cliente pidió cancelar por demora",
          },
          {
            orderId: "bbbbbbbb-3456-7890-abcd-ef1234567890",
            date: "2025-01-04T12:00:00.000Z",
            branchName: "Sucursal Norte",
            total: 900,
            cancellationReason: "Sin motivo registrado",
          },
        ],
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
        totals: { count: 2, revenueLost: 2400 },
      },
      isLoading: false,
      isError: false,
    } as never);
  });

  it("registra las pestañas de pedidos por día y por estado", () => {
    const ids = ORDERS_DASHBOARD_TABS.map((tab) => tab.id);

    expect(ids).toContain("pedidos-por-dia");
    expect(ids).toContain("pedidos-por-estado");
  });

  it("formatea la serie diaria como dd/mm sin corrimiento de zona", () => {
    const rows = buildOrdersByDayRows([
      { date: "2025-01-05", ordersCount: 3 },
    ]);

    expect(rows[0]).toEqual({
      label: "05/01",
      fullDate: "05/01/2025",
      orders: 3,
    });
  });

  it("muestra el encabezado del reporte por día", () => {
    renderWithQuery(<OrdersByDayChart />);

    expect(screen.getByText(/Pedidos por día en/i)).toBeInTheDocument();
  });

  it("muestra el estado vacío cuando no hay pedidos aunque la serie tenga ceros", () => {
    mockedByDay.mockReturnValue({
      data: {
        data: [{ date: "2025-01-05", ordersCount: 0 }],
        totals: { ordersCount: 0, days: 1 },
      },
      isLoading: false,
      isError: false,
    } as never);

    renderWithQuery(<OrdersByDayChart />);

    expect(screen.getByText(/No hay pedidos en/i)).toBeInTheDocument();
  });

  it("normaliza los estados y conserva el nombre completo", () => {
    const rows = buildOrdersByStatusRows([
      {
        status: "Pizza con ingredientes extra larga",
        count: 4,
        percentage: 40,
      },
    ]);

    expect(rows[0].name.length).toBeLessThan(
      "Pizza con ingredientes extra larga".length,
    );
    expect(rows[0].fullName).toBe("Pizza con ingredientes extra larga");
    expect(rows[0].percentage).toBe(40);
  });

  it("muestra el encabezado del reporte por estado", () => {
    renderWithQuery(<OrdersByStatusChart />);

    expect(screen.getByText(/Pedidos por estado en/i)).toBeInTheDocument();
  });

  it("muestra la tabla de detalle con el motivo de cada cancelación", () => {
    renderWithQuery(<CancelledOrdersChart />);

    expect(screen.getByText("Detalle de cancelaciones")).toBeInTheDocument();
    expect(
      screen.getByText("El cliente pidió cancelar por demora"),
    ).toBeInTheDocument();
    // Los pedidos viejos sin motivo muestran el placeholder, nunca vacío.
    expect(screen.getByText("Sin motivo registrado")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Norte")).toBeInTheDocument();
  });

  it("muestra el estado vacío del reporte de cancelados", () => {
    mockedCancelled.mockReturnValue({
      data: {
        data: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
        totals: { count: 0, revenueLost: 0 },
      },
      isLoading: false,
      isError: false,
    } as never);

    renderWithQuery(<CancelledOrdersChart />);

    expect(screen.getByText(/No hay pedidos cancelados en/i)).toBeInTheDocument();
    expect(
      screen.queryByText("Detalle de cancelaciones"),
    ).not.toBeInTheDocument();
  });
});
