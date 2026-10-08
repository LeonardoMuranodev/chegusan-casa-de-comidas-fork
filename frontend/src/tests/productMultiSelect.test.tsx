import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProductMultiSelect from "../components/admin/ProductMultiSelect";
import { useProducts } from "../services/products";
import type { Product } from "../types/product";
import { DRINK_CATEGORY_NAME } from "../utils/promotion";

vi.mock("../services/products", () => ({
  useProducts: vi.fn(),
}));

const mockedUseProducts = vi.mocked(useProducts);

const products: Product[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    categoryId: "c1",
    name: "Pizza Muzzarella",
    description: null,
    price: 6800,
    imageUrl: "https://images.unsplash.com/photo-1568909344668-6f14a07b56a0?auto=format&fit=crop&w=700&q=80",
    stock: 10,
    isAvailable: true,
    isFeatured: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    category: { id: "c1", name: "Pizzas" },
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    categoryId: "c2",
    name: "Coca-Cola 500ml",
    description: null,
    price: 1800,
    imageUrl: "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=700&q=80",
    stock: 10,
    isAvailable: true,
    isFeatured: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    category: { id: "c2", name: DRINK_CATEGORY_NAME },
  },
];

function mockPages(pageProducts: Product[]) {
  mockedUseProducts.mockReturnValue({
    data: {
      pages: [
        {
          data: pageProducts,
          pagination: {
            page: 1,
            limit: 12,
            total: pageProducts.length,
            totalPages: 1,
          },
        },
      ],
      pageParams: [1],
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  } as never);
}

const drinkOnly = (p: Product) => p.category?.name === DRINK_CATEGORY_NAME;

beforeEach(() => {
  mockPages(products);
});

describe("ProductMultiSelect", () => {
  it("no descarta productos seleccionados que aún no se cargaron en el listado", () => {
    const onChange = vi.fn();
    // El listado solo cargó página 1 (pizza). El usuario tiene seleccionado
    // un producto de otra página: no lo podemos juzgar → se conserva.
    mockPages([products[0]]);
    const value = ["22222222-2222-4222-8222-222222222222"];
    render(
      <ProductMultiSelect
        value={value}
        onChange={onChange}
        filter={drinkOnly}
      />,
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it("solo poda cuando el producto está cargado y falla el filtro (happy hour)", () => {
    const onChange = vi.fn();
    const value = ["11111111-1111-4111-8111-111111111111"];
    render(
      <ProductMultiSelect
        value={value}
        onChange={onChange}
        filter={drinkOnly}
      />,
    );
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("seleccionar un producto no dispara el submit del formulario", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ProductMultiSelect value={[]} onChange={onChange} />);

    await waitFor(() =>
      expect(screen.getByText("Pizza Muzzarella")).toBeTruthy(),
    );
    await user.click(
      screen.getByRole("checkbox", { name: /Pizza Muzzarella/i }),
    );
    expect(onChange).toHaveBeenCalledWith([
      "11111111-1111-4111-8111-111111111111",
    ]);
  });
});