import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { useRepeatOrder } from "../hooks/useRepeatOrder";
import { api } from "../services/api";
import { useCart } from "../context/CartContext";
import { useModal } from "../context/ModalContext";
import type { OrderDto } from "../services/orders";

vi.mock("../services/api", () => ({ api: { get: vi.fn() } }));
vi.mock("../context/CartContext", () => ({ useCart: vi.fn() }));
vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));

const mockedApiGet = vi.mocked(api.get);
const mockedUseCart = vi.mocked(useCart);
const mockedUseModal = vi.mocked(useModal);

const baseOrder = {
  id: "order-1",
  orderDetails: [
    {
      id: "d1",
      quantity: 2,
      unitPrice: 100,
      observations: null,
      product: { id: "p1", name: "Pizza", price: 100 },
    },
    {
      id: "d2",
      quantity: 1,
      unitPrice: 50,
      observations: null,
      product: { id: "p2", name: "Coca", price: 50 },
    },
  ],
} as unknown as OrderDto;

function setup() {
  const addItem = vi.fn();
  const alert = vi.fn();
  mockedUseCart.mockReturnValue({ addItem } as never);
  mockedUseModal.mockReturnValue({ alert } as never);
  const { result } = renderHook(() => useRepeatOrder(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <MemoryRouter initialEntries={["/pedidos"]}>
        <Routes>
          <Route path="/pedidos" element={children} />
          <Route path="/carrito" element={<div>estamos-en-carrito</div>} />
        </Routes>
      </MemoryRouter>
    ),
  });
  return { addItem, alert, repeat: result.current };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useRepeatOrder", () => {
  it("suma los disponibles al carrito y navega a /carrito", async () => {
    mockedApiGet
      .mockResolvedValueOnce({
        data: { data: { id: "p1", name: "Pizza", isAvailable: true } },
      } as never)
      .mockResolvedValueOnce({
        data: { data: { id: "p2", name: "Coca", isAvailable: true } },
      } as never);
    const { addItem, alert, repeat } = setup();

    await act(async () => {
      await repeat(baseOrder);
    });

    expect(addItem).toHaveBeenCalledTimes(2);
    expect(alert).not.toHaveBeenCalled();
    expect(
      await screen.findByText("estamos-en-carrito"),
    ).toBeTruthy();
  });

  it("si algo falta, alerta y no toca el carrito", async () => {
    mockedApiGet
      .mockResolvedValueOnce({
        data: { data: { id: "p1", name: "Pizza", isAvailable: true } },
      } as never)
      .mockResolvedValueOnce({
        data: { data: { id: "p2", name: "Coca", isAvailable: false } },
      } as never);
    const { addItem, alert, repeat } = setup();

    await act(async () => {
      await repeat(baseOrder);
    });

    expect(addItem).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledOnce();
    expect(vi.mocked(alert).mock.calls[0][0].message).toMatch(/Coca/);
    expect(screen.queryByText("estamos-en-carrito")).toBeNull();
  });
});

const orderWithOptions = {
  id: "order-2",
  orderDetails: [
    {
      id: "d1",
      quantity: 1,
      unitPrice: 2800,
      observations: null,
      product: { id: "p1", name: "Hamburguesa", price: 2000 },
      customizations: [
        { optionId: "opt-grande", type: "size", name: "Grande", priceDelta: 600 },
        { optionId: "opt-cheddar", type: "extra", name: "Cheddar", priceDelta: 200 },
      ],
    },
  ],
} as unknown as OrderDto;

const productWithOptions = {
  id: "p1",
  name: "Hamburguesa",
  isAvailable: true,
  options: [
    {
      id: "opt-grande",
      type: "size",
      name: "Grande",
      priceDelta: 600,
      isAvailable: true,
      sortOrder: 0,
    },
    {
      id: "opt-cheddar",
      type: "extra",
      name: "Cheddar",
      priceDelta: 200,
      isAvailable: true,
      sortOrder: 1,
    },
    {
      id: "opt-cebolla",
      type: "remove",
      name: "Cebolla",
      priceDelta: 0,
      isAvailable: true,
      sortOrder: 2,
    },
  ],
};

describe("useRepeatOrder con personalizaciones", () => {
  it("revincula las personalizaciones del snapshot con las opciones actuales", async () => {
    mockedApiGet.mockResolvedValueOnce({
      data: { data: productWithOptions },
    } as never);
    const { addItem, alert, repeat } = setup();

    await act(async () => {
      await repeat(orderWithOptions);
    });

    expect(alert).not.toHaveBeenCalled();
    expect(addItem).toHaveBeenCalledOnce();
    expect(addItem).toHaveBeenCalledWith(
      expect.objectContaining({ id: "p1" }),
      1,
      [expect.objectContaining({ id: "opt-grande" }), expect.objectContaining({ id: "opt-cheddar" })],
    );
  });

  it("descarta opciones que ya no existen y completa el tamaño obligatorio", async () => {
    mockedApiGet.mockResolvedValueOnce({
      data: {
        data: {
          ...productWithOptions,
          options: [
            ...productWithOptions.options.filter(
              (option) => option.id !== "opt-grande",
            ),
            {
              id: "opt-chico",
              type: "size",
              name: "Chico",
              priceDelta: 0,
              isAvailable: true,
              sortOrder: 0,
            },
          ],
        },
      },
    } as never);
    const { addItem, alert, repeat } = setup();

    await act(async () => {
      await repeat(orderWithOptions);
    });

    expect(alert).not.toHaveBeenCalled();
    const options = vi.mocked(addItem).mock.calls[0][2] as {
      id: string;
      type: string;
    }[];
    // El "Grande" del snapshot ya no existe: se descarta y, como el producto
    // ofrece tamaños, se completa con el primer disponible (Chico).
    expect(options.some((option) => option.id === "opt-cheddar")).toBe(true);
    expect(options.some((option) => option.id === "opt-grande")).toBe(false);
    expect(options.some((option) => option.type === "size")).toBe(true);
  });

  it("agrega el producto sin opciones cuando el snapshot no tiene personalizaciones", async () => {
    mockedApiGet.mockResolvedValueOnce({
      data: { data: { id: "p1", name: "Hamburguesa", isAvailable: true } },
    } as never);
    const { addItem, alert, repeat } = setup();

    const orderSinOpciones = {
      id: "order-3",
      orderDetails: [
        {
          id: "d1",
          quantity: 1,
          unitPrice: 2000,
          observations: null,
          product: { id: "p1", name: "Hamburguesa", price: 2000 },
        },
      ],
    } as unknown as OrderDto;

    await act(async () => {
      await repeat(orderSinOpciones);
    });

    expect(alert).not.toHaveBeenCalled();
    expect(addItem).toHaveBeenCalledWith(
      expect.objectContaining({ id: "p1" }),
      1,
      [],
    );
  });
});
