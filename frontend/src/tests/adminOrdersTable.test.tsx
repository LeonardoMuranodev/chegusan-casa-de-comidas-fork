import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminOrdersTable from "../components/admin/AdminOrdersTable";
import { useModal } from "../context/ModalContext";
import { useUpdateOrderStatus } from "../services/orders";
import type { AdminOrderDto } from "../services/orders";

vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));
vi.mock("../services/orders", async () => {
  const actual = await vi.importActual<typeof import("../services/orders")>(
    "../services/orders",
  );
  return { ...actual, useUpdateOrderStatus: vi.fn() };
});

const mockedUseModal = vi.mocked(useModal);
const mockedUseUpdateOrderStatus = vi.mocked(useUpdateOrderStatus);

const baseOrder = {
  creationDate: "2026-01-01T12:00:00.000Z",
  paymentMethod: "Efectivo",
  total: 1000,
  orderDetails: [],
} as unknown as AdminOrderDto;

const orders = [
  { ...baseOrder, id: "order-1", currentStatus: "Confirmado" },
  { ...baseOrder, id: "order-2", currentStatus: "Entregado" },
] as AdminOrderDto[];

function setup() {
  const alert = vi.fn().mockResolvedValue(undefined);
  mockedUseModal.mockReturnValue({ confirm: vi.fn(), alert } as never);

  const mutateAsync = vi.fn().mockResolvedValue({} as never);
  mockedUseUpdateOrderStatus.mockReturnValue({
    mutateAsync,
    isPending: false,
  } as never);

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminOrdersTable orders={orders} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { alert, mutateAsync };
}

async function openMenu(shortId: string) {
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", { name: `Acciones del pedido #${shortId}` }),
  );
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AdminOrdersTable avance de estado", () => {
  it("ofrece Pasar de estado segundo, después de Ver detalle", async () => {
    setup();
    await openMenu("ORDER-1");

    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Ver detalle",
      "Pasar de estado",
    ]);
  });

  it("avanza al siguiente estado al elegir la opción", async () => {
    const { mutateAsync } = setup();
    await openMenu("ORDER-1");
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("menuitem", { name: "Pasar de estado" }),
    );

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledWith({
      id: "order-1",
      status: "En preparación",
    });
  });

  it("oculta Pasar de estado en el menú de un pedido Entregado", async () => {
    setup();
    await openMenu("ORDER-2");

    const menu = screen.getByRole("menu");
    expect(
      within(menu).queryByRole("menuitem", { name: "Pasar de estado" }),
    ).not.toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "Ver detalle" }),
    ).toBeInTheDocument();
  });
});
