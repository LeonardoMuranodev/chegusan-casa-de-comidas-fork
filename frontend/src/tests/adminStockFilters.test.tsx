import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminStockPage from "../pages/admin/AdminStockPage";
import { useModal } from "../context/ModalContext";
import { useBranches } from "../services/branches";
import { useCategories } from "../services/categories";
import { useBranchStock, useUpdateBranchStock } from "../services/branchStock";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "1", rol: "administrador" } }),
}));

vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));
vi.mock("../services/branches", () => ({ useBranches: vi.fn() }));
vi.mock("../services/categories", () => ({ useCategories: vi.fn() }));
vi.mock("../services/branchStock", () => ({
  useBranchStock: vi.fn(),
  useUpdateBranchStock: vi.fn(),
}));
vi.mock("../components/admin/BranchIngredientsPanel", () => ({
  default: () => <div data-testid="ingredients-panel" />,
}));

const mockedUseModal = vi.mocked(useModal);
const mockedUseBranches = vi.mocked(useBranches);
const mockedUseCategories = vi.mocked(useCategories);
const mockedUseBranchStock = vi.mocked(useBranchStock);
const mockedUseUpdateBranchStock = vi.mocked(useUpdateBranchStock);

const BRANCH_ID = "branch-1";

function setup(entry: string) {
  mockedUseModal.mockReturnValue({ alert: vi.fn() } as never);
  mockedUseBranches.mockReturnValue({
    data: {
      data: [
        {
          id: BRANCH_ID,
          name: "Casa Central",
          street: "Av. Corrientes",
          number: "1234",
          city: "CABA",
          phone: "1140000001",
          isActive: true,
        },
      ],
    },
    isLoading: false,
  } as never);
  mockedUseCategories.mockReturnValue({
    data: { data: [{ id: "cat-1", name: "Hamburguesas" }] },
  } as never);
  mockedUseBranchStock.mockReturnValue({
    data: {
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  } as never);
  mockedUseUpdateBranchStock.mockReturnValue({ mutate: vi.fn() } as never);

  render(
    <MemoryRouter initialEntries={[entry]}>
      <AdminStockPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AdminStockPage — barra de filtros", () => {
  it("agrupa Tipo de stock con Categoría y Nivel en una sola fila", () => {
    setup(`/admin/stock?branchId=${BRANCH_ID}`);

    const tabSelect = screen.getByRole("button", { name: "Tipo de stock" });
    const group = tabSelect.closest(".flex.flex-wrap");

    expect(group).not.toBeNull();
    expect(group).toContainElement(
      screen.getByRole("button", { name: "Todas las categorías" }),
    );
    expect(group).toContainElement(
      screen.getByRole("button", { name: "Seleccionar…" }),
    );
  });

  it("mantiene el selector de pestaña en Ingredientes", () => {
    setup(`/admin/stock?branchId=${BRANCH_ID}&tab=ingredientes`);

    expect(screen.getByTestId("ingredients-panel")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tipo de stock" }),
    ).toBeInTheDocument();
    // Los filtros de producto no aplican a la pestaña de ingredientes.
    expect(
      screen.queryByRole("button", { name: "Todas las categorías" }),
    ).not.toBeInTheDocument();
  });
});
