import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import OrdersReportsSection from "../components/admin/dashboard/orders/OrdersReportsSection";
import { useAuth } from "../context/AuthContext";

vi.mock("../context/AuthContext", () => ({ useAuth: vi.fn() }));

vi.mock("../components/pedidos/StatsGrid", () => ({
  default: () => <div>stats</div>,
}));

vi.mock("../components/admin/dashboard/LowStockChart", () => ({
  default: () => <div>stock bajo</div>,
}));
vi.mock("../components/admin/dashboard/OutOfStockSection", () => ({
  default: () => <div>sin stock</div>,
}));
vi.mock("../components/admin/dashboard/TopSellingChart", () => ({
  default: () => <div>top facturación</div>,
}));
vi.mock("../components/admin/dashboard/BestSellingChart", () => ({
  default: () => <div>más vendidos</div>,
}));
vi.mock("../components/admin/dashboard/LeastSellingChart", () => ({
  default: () => <div>menos vendidos</div>,
}));
vi.mock("../components/admin/dashboard/branches/SalesByBranchChart", () => ({
  default: () => <div>ventas por sucursal</div>,
}));
vi.mock("../components/admin/dashboard/branches/ProductsByBranchChart", () => ({
  default: () => <div>productos por sucursal</div>,
}));
vi.mock("../components/admin/dashboard/branches/AttendedOrdersSection", () => ({
  default: () => <div>pedidos atendidos</div>,
}));
vi.mock("../components/admin/dashboard/promotions/PromotionsReportsSection", () => ({
  default: () => <div>reportes de promociones</div>,
}));
vi.mock("../components/admin/dashboard/customers/CustomersReportsSection", () => ({
  default: () => <div>reportes de clientes</div>,
}));
vi.mock("../components/admin/dashboard/orders/OrdersByBranchChart", () => ({
  default: () => <div>pedidos por sucursal chart</div>,
}));
vi.mock("../components/admin/dashboard/orders/OrdersByDayChart", () => ({
  default: () => <div>pedidos por día chart</div>,
}));
vi.mock("../components/admin/dashboard/orders/OrdersByStatusChart", () => ({
  default: () => <div>pedidos por estado chart</div>,
}));
vi.mock("../components/admin/dashboard/orders/AvgDeliveryTimeChart", () => ({
  default: () => <div>tiempo de entrega chart</div>,
}));
vi.mock("../components/admin/dashboard/orders/OrderStatusTimesChart", () => ({
  default: () => <div>tiempos por estado chart</div>,
}));
vi.mock("../components/admin/dashboard/orders/CancelledOrdersChart", () => ({
  default: () => <div>cancelados chart</div>,
}));
vi.mock("../components/admin/dashboard/shared/ReportSection", () => ({
  default: ({
    title,
    options,
  }: {
    title: string;
    options: { id: string; label: string }[];
  }) => (
    <section>
      <h2>{title}</h2>
      {options.map((option) => (
        <span key={option.id}>{option.label}</span>
      ))}
    </section>
  ),
}));

function mockUser(rol: string, overrides: Record<string, string> = {}) {
  vi.mocked(useAuth).mockReturnValue({
    user: {
      id: "1",
      first_name: "Ana",
      email: "ana@mail.com",
      rol,
      ...overrides,
    },
    isAuthenticated: true,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
  } as never);
}

describe("dashboard del administrador regional", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("oculta la sección comparativa por sucursal y adapta el subtítulo", () => {
    mockUser("administrador regional");
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/panel de administración de tu sucursal/i),
    ).toBeInTheDocument();
    expect(screen.queryByText("Reportes por sucursal")).not.toBeInTheDocument();
    expect(screen.getByText("Reportes")).toBeInTheDocument();
  });

  it("muestra el nombre completo y el rol del usuario autenticado", () => {
    mockUser("administrador regional", { last_name: "Pérez" });
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/sesión iniciada:/i)).toHaveTextContent("Ana Pérez");
    expect(screen.getByText("Admin regional")).toBeInTheDocument();
  });

  it("mantiene la sección comparativa para el administrador general", () => {
    mockUser("administrador");
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Reportes por sucursal")).toBeInTheDocument();
  });

  it("quita la pestaña Por sucursal de los reportes de pedidos", () => {
    mockUser("administrador regional");
    render(<OrdersReportsSection />);

    expect(screen.queryByText("Por sucursal")).not.toBeInTheDocument();
    expect(screen.getByText("Por día")).toBeInTheDocument();
    expect(screen.getByText("Por estado")).toBeInTheDocument();
  });

  it("conserva la pestaña Por sucursal para el administrador general", () => {
    mockUser("administrador");
    render(<OrdersReportsSection />);

    expect(screen.getByText("Por sucursal")).toBeInTheDocument();
  });
});
