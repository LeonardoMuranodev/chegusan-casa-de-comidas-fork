import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminOrdersTable from "../components/admin/AdminOrdersTable";
import { useModal } from "../context/ModalContext";
import { useUpdateOrderStatus } from "../services/orders";
import type { AdminOrderDto } from "../services/orders";
import {
  FALLBACK_ORDER_STATUSES,
  getAdvanceTargetEstado,
  getTransitionsMap,
  useAdvanceTarget,
  useTransitionsMap,
} from "../services/orderStatuses";

vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));
vi.mock("../services/orders", async () => {
  const actual = await vi.importActual<typeof import("../services/orders")>(
    "../services/orders",
  );
  return { ...actual, useUpdateOrderStatus: vi.fn() };
});
vi.mock("../services/orderStatuses", async () => {
  const actual = await vi.importActual<
    typeof import("../services/orderStatuses")
  >("../services/orderStatuses");
  return {
    ...actual,
    useTransitionsMap: vi.fn(),
    useAdvanceTarget: vi.fn(),
  };
});

const mockedUseModal = vi.mocked(useModal);
const mockedUseUpdateOrderStatus = vi.mocked(useUpdateOrderStatus);
const mockedUseTransitionsMap = vi.mocked(useTransitionsMap);
const mockedUseAdvanceTarget = vi.mocked(useAdvanceTarget);

const baseOrder = {
  creationDate: "2026-01-01T12:00:00.000Z",
  paymentMethod: "Efectivo",
  total: 1000,
  orderDetails: [],
} as unknown as AdminOrderDto;

const orders = [
  {
    ...baseOrder,
    id: "order-1",
    currentStatus: "Confirmado",
    statusHistories: [
      { id: "h1", status: "Pendiente", dateTime: "2026-01-01T12:00:00.000Z" },
      { id: "h2", status: "Confirmado", dateTime: "2026-01-01T12:05:00.000Z" },
    ],
  },
  { ...baseOrder, id: "order-2", currentStatus: "Entregado" },
] as AdminOrderDto[];

const REASON = "Motivo de cancelación de prueba";

function setup(promptResult: string | null = REASON) {
  const alert = vi.fn().mockResolvedValue(undefined);
  const confirm = vi.fn().mockResolvedValue(true);
  const prompt = vi.fn().mockResolvedValue(promptResult);
  mockedUseModal.mockReturnValue({ confirm, alert, prompt } as never);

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
  return { alert, confirm, prompt, mutateAsync };
}

async function openMenu(shortId: string) {
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", { name: `Acciones del pedido #${shortId}` }),
  );
  return user;
}

async function openChooser(shortId: string) {
  const user = await openMenu(shortId);
  await user.click(screen.getByRole("menuitem", { name: "Marcar estados" }));
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  // Por defecto todos los tests corren con el catálogo histórico.
  mockedUseTransitionsMap.mockReturnValue(
    getTransitionsMap(FALLBACK_ORDER_STATUSES),
  );
  mockedUseAdvanceTarget.mockReturnValue((name: string) =>
    getAdvanceTargetEstado(name, FALLBACK_ORDER_STATUSES),
  );
});

describe("AdminOrdersTable avance de estado", () => {
  it("ofrece Ver detalle, Pasar de estado y Marcar estados", async () => {
    setup();
    await openMenu("ORDER-1");

    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Ver detalle",
      "Pasar de estado",
      "Marcar estados",
    ]);
  });

  it("Pasar de estado avanza directo al primer destino no-cancelación", async () => {
    const { mutateAsync } = setup();
    const user = await openMenu("ORDER-1");

    // Confirmado tiene dos destinos (En preparación y Cancelado), pero el
    // avance lineal ignora la cancelación y va directo a En preparación.
    await user.click(screen.getByRole("menuitem", { name: "Pasar de estado" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledWith({
      id: "order-1",
      status: "En preparación",
    });
  });

  it("muestra marcados y fijos todos los estados por los que ya pasó", async () => {
    setup();
    await openChooser("ORDER-1");

    expect(screen.getByRole("checkbox", { name: "Pendiente" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Pendiente" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Confirmado" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Confirmado" })).toBeDisabled();
    expect(
      screen.getByRole("checkbox", { name: "En preparación" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "En preparación" }),
    ).toBeEnabled();
  });

  it("Confirmar avanza por el estado nuevo marcado", async () => {
    const { alert, mutateAsync } = setup();
    const user = await openChooser("ORDER-1");

    await user.click(screen.getByRole("checkbox", { name: "En preparación" }));
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledWith({
      id: "order-1",
      status: "En preparación",
    });
    expect(alert).toHaveBeenCalledWith({
      title: "Estado actualizado",
      message: 'El pedido pasó a "En preparación".',
    });
  });

  it("aplica en orden todos los estados nuevos marcados", async () => {
    const { mutateAsync } = setup();
    const user = await openChooser("ORDER-1");

    await user.click(screen.getByRole("checkbox", { name: "En preparación" }));
    await user.click(
      screen.getByRole("checkbox", { name: "Listo para entregar" }),
    );
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(2));
    expect(mutateAsync.mock.calls[0][0]).toEqual({
      id: "order-1",
      status: "En preparación",
    });
    expect(mutateAsync.mock.calls[1][0]).toEqual({
      id: "order-1",
      status: "Listo para entregar",
    });
  });

  it("Cancelar es excluyente y se confirma desde el modal", async () => {
    const { confirm, mutateAsync } = setup();
    const user = await openChooser("ORDER-1");

    await user.click(
      screen.getByRole("checkbox", { name: "Listo para entregar" }),
    );
    await user.click(screen.getByRole("checkbox", { name: "Cancelado" }));

    // Marcar Cancelado desmarca cualquier avance pendiente.
    expect(
      screen.getByRole("checkbox", { name: "Listo para entregar" }),
    ).not.toBeChecked();

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledWith({
      id: "order-1",
      status: "Cancelado",
      reason: REASON,
    });
    // El modal ya es la confirmación: no hay doble pregunta.
    expect(confirm).not.toHaveBeenCalled();
  });

  it("no cancela si el usuario no indica el motivo", async () => {
    const { alert, mutateAsync } = setup(null);
    const user = await openChooser("ORDER-1");

    await user.click(screen.getByRole("checkbox", { name: "Cancelado" }));
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Confirmar" })).toBeEnabled(),
    );
    expect(mutateAsync).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it("no aplica nada si la selección salta un estado intermedio", async () => {
    const { alert, mutateAsync } = setup();
    const user = await openChooser("ORDER-1");

    await user.click(screen.getByRole("checkbox", { name: "Despachado" }));
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith({
        title: "No se pudo actualizar el estado",
        message:
          'No se puede pasar de "Confirmado" a "Despachado". Marcá también los estados intermedios.',
      }),
    );
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("oculta Pasar de estado y Marcar estados en un pedido Entregado", async () => {
    setup();
    await openMenu("ORDER-2");

    const menu = screen.getByRole("menu");
    expect(
      within(menu).queryByRole("menuitem", { name: "Pasar de estado" }),
    ).not.toBeInTheDocument();
    expect(
      within(menu).queryByRole("menuitem", { name: "Marcar estados" }),
    ).not.toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "Ver detalle" }),
    ).toBeInTheDocument();
  });
});
