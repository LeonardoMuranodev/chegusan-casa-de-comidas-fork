import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import OrdersTable from "../components/pedidos/OrdersTable";
import { useModal } from "../context/ModalContext";
import { useCancelOrder } from "../services/orders";
import type { OrderDto } from "../services/orders";

vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));
vi.mock("../hooks/useRepeatOrder", () => ({
  useRepeatOrder: () => vi.fn(),
}));
vi.mock("../services/orders", async () => {
  const actual = await vi.importActual<typeof import("../services/orders")>(
    "../services/orders",
  );
  return { ...actual, useCancelOrder: vi.fn() };
});

const mockedUseModal = vi.mocked(useModal);
const mockedUseCancelOrder = vi.mocked(useCancelOrder);

const baseOrder = {
  creationDate: "2026-01-01T12:00:00.000Z",
  paymentMethod: "Efectivo",
  total: 1000,
  orderDetails: [],
} as unknown as OrderDto;

const makeOrder = (id: string, currentStatus: OrderDto["currentStatus"]) =>
  ({ ...baseOrder, id, currentStatus }) as OrderDto;

const REASON = "Motivo de cancelación de prueba";

function setup(
  orders: OrderDto[],
  confirmValue = true,
  promptValue: string | null = REASON,
) {
  const confirm = vi.fn().mockResolvedValue(confirmValue);
  const alert = vi.fn().mockResolvedValue(undefined);
  const prompt = vi.fn().mockResolvedValue(promptValue);
  mockedUseModal.mockReturnValue({ confirm, alert, prompt } as never);

  const mutateAsync = vi.fn().mockResolvedValue(baseOrder);
  mockedUseCancelOrder.mockReturnValue({
    mutateAsync,
    isPending: false,
  } as never);

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <OrdersTable orders={orders} />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { confirm, alert, prompt, mutateAsync };
}

async function openMenu(id: string) {
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", {
      name: `Acciones del pedido #${id.slice(0, 8).toUpperCase()}`,
    }),
  );
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("OrdersTable cancelar pedido", () => {
  it("muestra Cancelar pedido en un pedido Confirmado", async () => {
    setup([makeOrder("order-conf", "Confirmado")]);
    await openMenu("order-conf");

    expect(
      screen.getByRole("menuitem", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });

  it("muestra Cancelar pedido en un pedido Pendiente", async () => {
    setup([makeOrder("order-pend", "Pendiente")]);
    await openMenu("order-pend");

    expect(
      screen.getByRole("menuitem", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });

  it("oculta Cancelar pedido en un pedido En preparación", async () => {
    setup([makeOrder("order-prep", "En preparación")]);
    await openMenu("order-prep");

    expect(
      screen.queryByRole("menuitem", { name: "Cancelar pedido" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Ver seguimiento" }),
    ).toBeInTheDocument();
  });

  it("oculta Cancelar pedido en un pedido Entregado", async () => {
    setup([makeOrder("order-done", "Entregado")]);
    await openMenu("order-done");

    expect(
      screen.queryByRole("menuitem", { name: "Cancelar pedido" }),
    ).not.toBeInTheDocument();
  });

  it("cancela tras confirmar el diálogo", async () => {
    const { confirm, mutateAsync, alert } = setup(
      [makeOrder("order-1", "Confirmado")],
      true,
    );
    const user = await openMenu("order-1");

    await user.click(screen.getByRole("menuitem", { name: "Cancelar pedido" }));

    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({
        id: "order-1",
        reason: REASON,
      }),
    );
    expect(confirm).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Pedido cancelado" }),
      ),
    );
  });

  it("no cancela si el usuario rechaza el diálogo", async () => {
    const { mutateAsync, alert } = setup(
      [makeOrder("order-1", "Confirmado")],
      false,
    );
    const user = await openMenu("order-1");

    await user.click(screen.getByRole("menuitem", { name: "Cancelar pedido" }));

    await waitFor(() => expect(alert).not.toHaveBeenCalled());
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("no cancela si el usuario no indica el motivo", async () => {
    const { mutateAsync, alert } = setup(
      [makeOrder("order-1", "Confirmado")],
      true,
      null,
    );
    const user = await openMenu("order-1");

    await user.click(screen.getByRole("menuitem", { name: "Cancelar pedido" }));

    await waitFor(() => expect(alert).not.toHaveBeenCalled());
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("muestra el error si la cancelación falla", async () => {
    const { mutateAsync, alert } = setup(
      [makeOrder("order-1", "Confirmado")],
      true,
    );
    mutateAsync.mockRejectedValueOnce(new Error("No se pudo cancelar"));
    const user = await openMenu("order-1");

    await user.click(screen.getByRole("menuitem", { name: "Cancelar pedido" }));

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        expect.objectContaining({ title: "No se pudo cancelar el pedido" }),
      ),
    );
    expect(alert.mock.calls[0][0].message).toContain("No se pudo cancelar");
  });
});
