import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import OutOfStockSection from "../components/admin/dashboard/OutOfStockSection";
import LowStockChart from "../components/admin/dashboard/LowStockChart";
import { useAdminProducts } from "../services/adminProducts";
import type { AdminProductsQuery } from "../services/adminProducts";
import { useBranches } from "../services/branches";
import { useAuth } from "../context/AuthContext";

vi.mock("../services/adminProducts", () => ({
  useAdminProducts: vi.fn(),
}));

vi.mock("../services/branches", () => ({
  useBranches: vi.fn(),
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAdminProducts = vi.mocked(useAdminProducts);
const mockedUseBranches = vi.mocked(useBranches);
const mockedUseAuth = vi.mocked(useAuth);

const BRANCHES = [
  { id: "branch-centro", name: "Sucursal Centro", isActive: true },
  { id: "branch-norte", name: "Sucursal Norte", isActive: true },
];

const PRODUCT = {
  id: "product-1",
  name: "Pizza",
  category: { id: "cat-1", name: "Comidas" },
};

const lastCall = () => {
  const calls = mockedUseAdminProducts.mock.calls;
  return calls[calls.length - 1];
};

const lastQuery = (): AdminProductsQuery => lastCall()?.[0] ?? {};

const lastOptions = (): { enabled?: boolean } | undefined => lastCall()?.[1];

describe("selector de sucursal en reportes de stock", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockedUseAuth.mockReturnValue({
      user: { id: "u1", first_name: "Admin", email: "a@a.com", rol: "administrador", branchId: "branch-norte" },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    mockedUseBranches.mockReturnValue({
      data: { data: BRANCHES, pagination: { page: 1, limit: 100, total: 2, totalPages: 1 } },
      isLoading: false,
    } as unknown as ReturnType<typeof useBranches>);

    mockedUseAdminProducts.mockReturnValue({
      data: { data: [PRODUCT], pagination: { page: 1, limit: 50, total: 1, totalPages: 1 } },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useAdminProducts>);
  });

  it("arranca en la sucursal del admin y la pasa a la consulta", async () => {
    render(
      <MemoryRouter>
        <OutOfStockSection />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(lastQuery().branchId).toBe("branch-norte");
    });

    expect(lastOptions()?.enabled).toBe(true);
    expect(
      screen.getByRole("button", {
        name: /seleccionar sucursal del reporte de stock/i,
      }),
    ).toHaveTextContent("Sucursal Norte");
    expect(screen.getByText(/productos agotados/i)).toHaveTextContent(
      "Sucursal Norte",
    );
  });

  it("reconsulta con la sucursal elegida al cambiar el selector", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <OutOfStockSection />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(lastQuery().branchId).toBe("branch-norte");
    });

    await user.click(
      screen.getByRole("button", {
        name: /seleccionar sucursal del reporte de stock/i,
      }),
    );
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }));

    await waitFor(() => {
      expect(lastQuery().branchId).toBe("branch-centro");
    });
  });

  it("oculta el selector y consulta la sucursal del administrador regional", async () => {
    mockedUseAuth.mockReturnValue({
      user: {
        id: "u2",
        first_name: "Regional",
        email: "regional@a.com",
        rol: "administrador regional",
        branchId: "branch-norte",
      },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    render(
      <MemoryRouter>
        <OutOfStockSection />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(lastQuery().branchId).toBe("branch-norte");
    });

    expect(
      screen.queryByRole("button", {
        name: /seleccionar sucursal del reporte de stock/i,
      }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/productos agotados/i)).toHaveTextContent(
      "Sucursal Norte",
    );
  });

  it("stock bajo también consulta por la sucursal y el umbral", async () => {
    render(
      <MemoryRouter>
        <LowStockChart />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(lastQuery()).toMatchObject({
        branchId: "branch-norte",
        stockMax: 10,
      });
    });

    expect(screen.getByText(/productos con menos de/i)).toHaveTextContent(
      "Sucursal Norte",
    );
  });
});
