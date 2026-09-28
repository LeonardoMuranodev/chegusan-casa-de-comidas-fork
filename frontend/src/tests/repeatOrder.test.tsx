import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { useRepeatOrder } from "../components/pedidos/useRepeatOrder";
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
