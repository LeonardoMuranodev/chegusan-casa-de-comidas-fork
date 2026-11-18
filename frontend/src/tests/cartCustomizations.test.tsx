import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { CartProvider, useCart } from "../context/CartContext";
import type { Product, ProductOption } from "../types/product";

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: "p1",
  categoryId: "c1",
  name: "Hamburguesa",
  description: null,
  price: 2000,
  imageUrl: "http://test/img.png",
  stock: 10,
  isAvailable: true,
  isFeatured: false,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  ...overrides,
});

const sizes: ProductOption[] = [
  {
    id: "opt-size-chico",
    type: "size",
    name: "Chico",
    priceDelta: 0,
    isAvailable: true,
    sortOrder: 0,
  },
  {
    id: "opt-size-grande",
    type: "size",
    name: "Grande",
    priceDelta: 600,
    isAvailable: true,
    sortOrder: 1,
  },
];

const extras: ProductOption[] = [
  {
    id: "opt-extra-cheddar",
    type: "extra",
    name: "Cheddar",
    priceDelta: 200,
    isAvailable: true,
    sortOrder: 2,
  },
];

const renderCart = () =>
  renderHook(() => useCart(), {
    wrapper: ({ children }) => <CartProvider>{children}</CartProvider>,
  });

beforeEach(() => {
  localStorage.clear();
});

describe("carrito con personalizaciones", () => {
  it("mantene líneas separadas para el mismo producto con distinta configuración", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addItem(product, 1, [sizes[1]]);
      result.current.addItem(product, 2, [sizes[1], extras[0]]);
    });

    expect(result.current.items).toHaveLength(2);
    expect(result.current.getTotalItems()).toBe(3);
  });

  it("suma la cantidad cuando la línea es idéntica", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addItem(product, 1, [sizes[1], extras[0]]);
      result.current.addItem(product, 2, [extras[0], sizes[1]]);
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].quantity).toBe(3);
  });

  it("agrupa productos sin personalizaciones en una sola línea", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addItem(product, 1);
      result.current.addItem(product, 1);
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].options).toEqual([]);
  });

  it("el subtotal incluye los recargos de las personalizaciones", () => {
    const { result } = renderCart();

    act(() => {
      result.current.addItem(makeProduct(), 1, [sizes[1], extras[0]]);
    });

    // 2000 base + 600 grande + 200 cheddar
    expect(result.current.getSubtotal()).toBe(2800);
  });

  it("actualiza y elimina por lineId, no por producto", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addItem(product, 1, [sizes[0]]);
      result.current.addItem(product, 1, [sizes[1]]);
    });

    const [plainLine, grandeLine] = result.current.items;
    expect(plainLine.lineId).not.toBe(grandeLine.lineId);

    act(() => {
      result.current.updateQuantity(grandeLine.lineId, 1);
    });
    expect(result.current.items.find((i) => i.lineId === grandeLine.lineId)?.quantity).toBe(2);
    expect(result.current.items.find((i) => i.lineId === plainLine.lineId)?.quantity).toBe(1);

    act(() => {
      result.current.removeItem(plainLine.lineId);
    });
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].lineId).toBe(grandeLine.lineId);
  });

  it("migra carritos guardados antes de las personalizaciones", () => {
    const legacy = [
      { product: makeProduct(), quantity: 2 },
      { product: makeProduct({ id: "p2", price: 500 }), quantity: 1 },
    ];
    localStorage.setItem("chegusan_cart", JSON.stringify(legacy));

    const { result } = renderCart();

    expect(result.current.items).toHaveLength(2);
    expect(result.current.items[0].options).toEqual([]);
    expect(result.current.items[0].lineId).toBe("p1::");
    expect(result.current.getSubtotal()).toBe(2000 * 2 + 500);
  });

  it("permite actualizar las personalizaciones de una línea recalculando precio y lineId", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addItem(product, 1, [sizes[0]]);
    });

    const initialLineId = result.current.items[0].lineId;
    expect(result.current.getSubtotal()).toBe(2000);

    act(() => {
      result.current.updateItemOptions(initialLineId, [sizes[1], extras[0]]);
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].lineId).not.toBe(initialLineId);
    expect(result.current.items[0].options).toHaveLength(2);
    expect(result.current.getSubtotal()).toBe(2800);
  });

  it("fusiona cantidades cuando al editar opciones el nuevo lineId ya existía", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addItem(product, 1, [sizes[0]]);
      result.current.addItem(product, 2, [sizes[1]]);
    });

    expect(result.current.items).toHaveLength(2);
    const lineToUpdate = result.current.items[0].lineId;

    act(() => {
      result.current.updateItemOptions(lineToUpdate, [sizes[1]]);
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].quantity).toBe(3);
    expect(result.current.items[0].options).toEqual([sizes[1]]);
  });
});
