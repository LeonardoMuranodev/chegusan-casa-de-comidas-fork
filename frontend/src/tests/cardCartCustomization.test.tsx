import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CardCart from "../components/carrito/CardCart";
import type { Product, ProductOption } from "../types/product";

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: "prod-1",
  categoryId: "cat-1",
  name: "Doble Chegusan",
  description: "Doble carne y cheddar",
  price: 9900,
  imageUrl: "http://test/img.png",
  stock: 10,
  isAvailable: true,
  isFeatured: false,
  hasOptions: true,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  options: [
    {
      id: "opt-extra-carne",
      type: "extra",
      name: "Medallón de carne extra",
      priceDelta: 1600,
      isAvailable: true,
      sortOrder: 0,
    },
    {
      id: "opt-remove-cebolla",
      type: "remove",
      name: "Cebolla",
      priceDelta: 0,
      isAvailable: true,
      sortOrder: 1,
    },
  ],
  ...overrides,
});

const renderCardCart = (props: React.ComponentProps<typeof CardCart>) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CardCart {...props} />
    </QueryClientProvider>,
  );
};

describe("CardCart personalizaciones", () => {
  it("muestra botón 'Personalizar' cuando el producto tiene opciones pero la línea no tiene ninguna elegida", () => {
    const onUpdateOptions = vi.fn();
    renderCardCart({
      product: makeProduct(),
      options: [],
      lineId: "prod-1::",
      quantity: 1,
      promo: { amount: 0 },
      lineTotal: 9900,
      onRemove: vi.fn(),
      onUpdateQuantity: vi.fn(),
      onUpdateOptions,
    });

    const customizeButton = screen.getByRole("button", {
      name: /personalizar doble chegusan/i,
    });
    expect(customizeButton).toBeInTheDocument();

    fireEvent.click(customizeButton);
    expect(
      screen.getByText(/personalizar doble chegusan/i),
    ).toBeInTheDocument();
  });

  it("muestra botón 'Editar' junto a los badges cuando ya tiene personalizaciones", () => {
    const product = makeProduct();
    const chosenOption = product.options![0];
    const onUpdateOptions = vi.fn();

    renderCardCart({
      product,
      options: [chosenOption],
      lineId: "prod-1::opt-extra-carne",
      quantity: 1,
      promo: { amount: 0 },
      lineTotal: 11500,
      onRemove: vi.fn(),
      onUpdateQuantity: vi.fn(),
      onUpdateOptions,
    });

    expect(
      screen.getByText(`+ ${chosenOption.name}`),
    ).toBeInTheDocument();

    const editButton = screen.getByRole("button", {
      name: /editar personalizaciones de doble chegusan/i,
    });
    expect(editButton).toBeInTheDocument();

    fireEvent.click(editButton);
    expect(
      screen.getByText(/personalizar doble chegusan/i),
    ).toBeInTheDocument();
  });
});
