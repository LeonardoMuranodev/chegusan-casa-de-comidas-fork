import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CustomersOverviewSection from "../components/admin/dashboard/customers/CustomersOverviewSection";
import TopCustomersSection from "../components/admin/dashboard/customers/TopCustomersSection";
import CustomersActivitySection from "../components/admin/dashboard/customers/CustomersActivitySection";
import CustomersPreferencesSection from "../components/admin/dashboard/customers/CustomersPreferencesSection";
import InactiveCustomersSection from "../components/admin/dashboard/customers/InactiveCustomersSection";
import CustomersReportsSection from "../components/admin/dashboard/customers/CustomersReportsSection";
import { useAdminBranches } from "../hooks/useAdminBranches";
import {
  useCustomersOverview,
  useTopCustomers,
  useCustomersActivity,
  useCustomersPreferences,
  useInactiveCustomers,
} from "../services/reports/customers";
import type {
  CustomersActivityResponse,
  CustomersOverviewResponse,
  CustomersPreferencesResponse,
  InactiveCustomersResponse,
  TopCustomersResponse,
} from "../services/reports/customers";

vi.mock("../hooks/useAdminBranches", () => ({
  useAdminBranches: vi.fn(),
}));

vi.mock("../services/reports/customers", async () => {
  const actual = await vi.importActual<
    typeof import("../services/reports/customers")
  >("../services/reports/customers");
  return {
    ...actual,
    useCustomersOverview: vi.fn(),
    useTopCustomers: vi.fn(),
    useCustomersActivity: vi.fn(),
    useCustomersPreferences: vi.fn(),
    useInactiveCustomers: vi.fn(),
  };
});

const mockedAdminBranches = vi.mocked(useAdminBranches);
const mockedOverview = vi.mocked(useCustomersOverview);
const mockedTop = vi.mocked(useTopCustomers);
const mockedActivity = vi.mocked(useCustomersActivity);
const mockedPreferences = vi.mocked(useCustomersPreferences);
const mockedInactive = vi.mocked(useInactiveCustomers);

const OVERVIEW: CustomersOverviewResponse = {
  scope: { ordersCount: 3, customersCount: 2, revenue: 1500 },
  ticket: { averagePerOrder: 500, averagePerCustomer: 750 },
  frequency: {
    ordersPerCustomer: 1.5,
    weeklyRate: 0.35,
    monthlyRate: 1.5,
    distribution: [
      { label: "1 pedido", customers: 1, percentage: 50 },
      { label: "2 a 3 pedidos", customers: 1, percentage: 50 },
      { label: "4 a 6 pedidos", customers: 0, percentage: 0 },
      { label: "7 o más", customers: 0, percentage: 0 },
    ],
  },
  newVsRecurring: {
    new: {
      ordersCount: 1,
      customersCount: 1,
      revenue: 300,
      ordersPercentage: 33.3,
      revenuePercentage: 20,
    },
    recurring: {
      ordersCount: 2,
      customersCount: 1,
      revenue: 1200,
      ordersPercentage: 66.7,
      revenuePercentage: 80,
    },
  },
};

const TOP: TopCustomersResponse = {
  data: [
    {
      rank: 1,
      userId: "user-a",
      name: "Ana Activa",
      email: "ana@example.com",
      ordersCount: 3,
      totalSpent: 1500,
      averageTicket: 500,
      lastOrderDate: "2026-11-01T12:00:00.000Z",
    },
    {
      rank: 2,
      userId: "user-b",
      name: "Beto Nuevo",
      email: "beto@example.com",
      ordersCount: 1,
      totalSpent: 300,
      averageTicket: 300,
      lastOrderDate: "2026-11-02T12:00:00.000Z",
    },
  ],
  totals: { customersCount: 2, revenue: 1800 },
};

const ACTIVITY: CustomersActivityResponse = {
  scope: { ordersCount: 3 },
  byDay: [
    { dayOfWeek: 0, label: "Domingo", ordersCount: 0, percentage: 0 },
    { dayOfWeek: 1, label: "Lunes", ordersCount: 0, percentage: 0 },
    { dayOfWeek: 2, label: "Martes", ordersCount: 0, percentage: 0 },
    { dayOfWeek: 3, label: "Miércoles", ordersCount: 0, percentage: 0 },
    { dayOfWeek: 4, label: "Jueves", ordersCount: 0, percentage: 0 },
    { dayOfWeek: 5, label: "Viernes", ordersCount: 3, percentage: 100 },
    { dayOfWeek: 6, label: "Sábado", ordersCount: 0, percentage: 0 },
  ],
  byHour: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    ordersCount: hour === 21 ? 3 : 0,
    percentage: hour === 21 ? 100 : 0,
  })),
  peakDay: { dayOfWeek: 5, label: "Viernes", ordersCount: 3 },
  peakHour: { hour: 21, label: "21:00", ordersCount: 3 },
};

const PREFERENCES: CustomersPreferencesResponse = {
  products: [
    {
      productId: "product-1",
      name: "Pizza Muzza",
      categoryName: "Pizzas",
      unitsSold: 6,
      ordersCount: 3,
      revenue: 600,
      unitsPercentage: 54.5,
    },
    {
      productId: "product-2",
      name: "Empanada",
      categoryName: "Empanadas",
      unitsSold: 4,
      ordersCount: 2,
      revenue: 400,
      unitsPercentage: 36.4,
    },
  ],
  categories: [
    {
      categoryId: "category-1",
      name: "Pizzas",
      unitsSold: 6,
      ordersCount: 3,
      revenue: 600,
      unitsPercentage: 54.5,
    },
    {
      categoryId: "category-2",
      name: "Empanadas",
      unitsSold: 4,
      ordersCount: 2,
      revenue: 400,
      unitsPercentage: 36.4,
    },
  ],
  totals: { unitsSold: 11, ordersCount: 3 },
};

const INACTIVE: InactiveCustomersResponse = {
  summary: {
    inactiveCount: 2,
    withHistory: 1,
    neverPurchased: 1,
    totalCustomers: 5,
  },
  data: [
    {
      userId: "user-1",
      name: "Inés Historial",
      email: "ines@example.com",
      registeredAt: "2026-09-01T12:00:00.000Z",
      lastOrderDate: "2026-10-01T12:00:00.000Z",
      ordersCount: 1,
      totalSpent: 100,
      daysInactive: 31,
      neverPurchased: false,
    },
    {
      userId: "user-2",
      name: "Nora Nunca",
      email: "nora@example.com",
      registeredAt: "2026-09-20T12:00:00.000Z",
      lastOrderDate: null,
      ordersCount: 0,
      totalSpent: 0,
      daysInactive: 20,
      neverPurchased: true,
    },
  ],
  pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
};

const renderInRouter = (ui: React.ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe("Reportes admin de clientes", () => {
  beforeEach(() => {
    mockedAdminBranches.mockReturnValue({
      data: {
        data: [{ id: "branch-1", name: "Centro" }],
        pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
      },
      isRegional: true,
    } as never);
    mockedOverview.mockReturnValue({
      data: OVERVIEW,
      isLoading: false,
      isError: false,
    } as never);
    mockedTop.mockReturnValue({
      data: TOP,
      isLoading: false,
      isError: false,
    } as never);
    mockedActivity.mockReturnValue({
      data: ACTIVITY,
      isLoading: false,
      isError: false,
    } as never);
    mockedPreferences.mockReturnValue({
      data: PREFERENCES,
      isLoading: false,
      isError: false,
    } as never);
    mockedInactive.mockReturnValue({
      data: INACTIVE,
      isLoading: false,
      isError: false,
    } as never);
  });

  it("muestra el resumen de ticket, frecuencia y nuevos vs. recurrentes", () => {
    renderInRouter(<CustomersOverviewSection />);

    expect(screen.getByText("Ticket promedio")).toBeInTheDocument();
    expect(screen.getByText("AR$ 500")).toBeInTheDocument();
    expect(screen.getByText("AR$ 750")).toBeInTheDocument();
    expect(screen.getByText("Frecuencia de compra")).toBeInTheDocument();
    expect(screen.getByText("Nuevos vs. recurrentes")).toBeInTheDocument();
    expect(screen.getByText("Nuevos")).toBeInTheDocument();
    expect(screen.getByText("Recurrentes")).toBeInTheDocument();
    expect(screen.getByText("66,7%")).toBeInTheDocument();
  });

  it("indica la sucursal del administrador regional en los textos", () => {
    renderInRouter(<CustomersOverviewSection />);

    expect(screen.getByText("sucursal Centro")).toBeInTheDocument();
  });

  it("muestra el ranking histórico de clientes", () => {
    renderInRouter(<TopCustomersSection />);

    expect(screen.getByText("Ana Activa")).toBeInTheDocument();
    expect(screen.getByText("Beto Nuevo")).toBeInTheDocument();
    expect(screen.getAllByText("AR$ 1.500").length).toBeGreaterThan(0);
    expect(screen.getByText(/2 clientes con compras/)).toBeInTheDocument();
    expect(screen.getByLabelText("Seleccionar cantidad de clientes del ranking"))
      .toBeInTheDocument();
  });

  it("muestra los picos de actividad por día y horario", () => {
    renderInRouter(<CustomersActivitySection />);

    expect(screen.getByText("Día con más pedidos")).toBeInTheDocument();
    expect(screen.getByText("Viernes")).toBeInTheDocument();
    expect(screen.getByText("Horario con más pedidos")).toBeInTheDocument();
    expect(screen.getByText("21:00")).toBeInTheDocument();
    expect(screen.getByText("Pedidos por día")).toBeInTheDocument();
    expect(screen.getByText("Pedidos por horario")).toBeInTheDocument();
  });

  it("muestra preferencias por producto y categoría", () => {
    renderInRouter(<CustomersPreferencesSection />);

    expect(screen.getAllByText("Pizza Muzza").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Empanada").length).toBeGreaterThan(0);
    expect(screen.getByText("Unidades vendidas")).toBeInTheDocument();
    expect(screen.getAllByText("54,5%").length).toBeGreaterThan(0);
    expect(screen.queryByText("Sin categoría")).not.toBeInTheDocument();
  });

  it("muestra los clientes inactivos y su estado", () => {
    renderInRouter(<InactiveCustomersSection />);

    expect(screen.getByText("Inés Historial")).toBeInTheDocument();
    expect(screen.getByText("Nora Nunca")).toBeInTheDocument();
    expect(screen.getByText("Nunca compró")).toBeInTheDocument();
    expect(screen.getByText("Sin compras")).toBeInTheDocument();
    expect(screen.getByText("Con historial")).toBeInTheDocument();
    expect(screen.getByText("de 5 clientes")).toBeInTheDocument();
  });

  it("muestra el estado vacío del resumen", () => {
    mockedOverview.mockReturnValue({
      data: {
        ...OVERVIEW,
        scope: { ordersCount: 0, customersCount: 0, revenue: 0 },
      },
      isLoading: false,
      isError: false,
    } as never);

    renderInRouter(<CustomersOverviewSection />);

    expect(
      screen.getByText(/No hay compras de clientes registrados/),
    ).toBeInTheDocument();
  });

  it("integra las pestañas de reportes de clientes", () => {
    renderInRouter(<CustomersReportsSection />);

    expect(
      screen.getByRole("tab", { name: "Resumen" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Ranking" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Días y horarios" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Preferencias" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Inactivos" }),
    ).toBeInTheDocument();
  });
});
