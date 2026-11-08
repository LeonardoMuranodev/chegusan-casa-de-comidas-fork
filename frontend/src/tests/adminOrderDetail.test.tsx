import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import AdminOrderDetailPage from "../pages/admin/AdminOrderDetailPage";
import { useModal } from "../context/ModalContext";
import { useOrder, useUpdateOrderStatus } from "../services/orders";
import type { OrderDto } from "../services/orders";

vi.mock("../context/ModalContext", () => ({ useModal: vi.fn() }));
vi.mock("../services/orders", async () => {
  const actual = await vi.importActual<typeof import("../services/orders")>(
    "../services/orders",
  );
  return { ...actual, useOrder: vi.fn(), useUpdateOrderStatus: vi.fn() };
});
vi.mock("../services/orderStatuses", async () => {
  const actual = await vi.importActual<
    typeof import("../services/orderStatuses")
  >("../services/orderStatuses");
  return { ...actual, useTransitionsMap: vi.fn() };
});

import {
  FALLBACK_ORDER_STATUSES,
  getTransitionsMap,
  useTransitionsMap,
} from "../services/orderStatuses";

const mockedUseTransitionsMap = vi.mocked(useTransitionsMap);

const mockedUseModal = vi.mocked(useModal);
const mockedUseOrder = vi.mocked(useOrder);
const mockedUseUpdateOrderStatus = vi.mocked(useUpdateOrderStatus);

const order = {
  id: "order-1",
  currentStatus: "Confirmado",
  creationDate: "2026-01-01T12:00:00.000Z",
  paymentMethod: "Efectivo",
  orderDetails: [],
} as unknown as OrderDto;

// `confirm` queda pendiente hasta que el test lo resuelva a mano. Asi se puede
// simular el estado real: el dialogo abierto, la mutacion todavia sin disparar.
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

let confirmCall: ReturnType<typeof deferred<boolean>>;

const REASON = "Motivo de cancelación de prueba";

function setup(
  currentStatus: string = "Confirmado",
  promptResult: string | null = REASON,
) {
  const confirm = vi.fn(() => confirmCall.promise);
  const alert = vi.fn().mockResolvedValue(undefined);
  const prompt = vi.fn().mockResolvedValue(promptResult);
  mockedUseModal.mockReturnValue({ confirm, alert, prompt } as never);

  const mutateAsync = vi.fn().mockResolvedValue({} as never);
  const isPending = { value: false };
  mockedUseUpdateOrderStatus.mockReturnValue({
    mutateAsync,
    isPending: isPending.value,
  } as never);
  mockedUseOrder.mockReturnValue({
    data: { ...order, currentStatus },
    isLoading: false,
    error: null,
  } as never);

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/admin/pedidos/order-1"]}>
        <Routes>
          <Route path="/admin/pedidos/:id" element={children} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

  render(<AdminOrderDetailPage />, { wrapper: Wrapper });
  return { confirm, alert, prompt, mutateAsync };
}

beforeEach(() => {
  vi.clearAllMocks();
  confirmCall = deferred<boolean>();
  // Por defecto todos los tests corren con el mapa del catálogo histórico.
  mockedUseTransitionsMap.mockReturnValue(
    getTransitionsMap(FALLBACK_ORDER_STATUSES),
  );
});

describe("AdminOrderDetailPage transiciones", () => {
  it("expone el botón de cancelar desde un estado con transición pendiente", () => {
    setup();
    expect(
      screen.getByRole("button", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });

  it("deshabilita los botones mientras el confirm está abierto", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Cancelar pedido" }),
      ).toBeDisabled();
    });
  });

  it("no ejecuta la transición hasta que el usuario confirma", async () => {
    const { mutateAsync } = setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    expect(mutateAsync).not.toHaveBeenCalled();

    confirmCall.resolve(true);
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledWith({
      id: "order-1",
      status: "Cancelado",
      reason: REASON,
    });
  });

  it("no transiciona si el usuario no indica el motivo", async () => {
    const { mutateAsync, alert } = setup("Confirmado", null);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    confirmCall.resolve(true);

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Cancelar pedido" }),
      ).toBeEnabled(),
    );
    expect(mutateAsync).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it("no transiciona si el usuario cierra el diálogo", async () => {
    const { mutateAsync, alert } = setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    confirmCall.resolve(false);

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Cancelar pedido" }),
      ).toBeEnabled(),
    );
    expect(mutateAsync).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it("libera la guarda tras un error para permitir reintentar", async () => {
    const { mutateAsync } = setup();
    mutateAsync.mockRejectedValueOnce(new Error("boom"));
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    confirmCall.resolve(true);

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Cancelar pedido" }),
      ).toBeEnabled(),
    );

    // Un segundo intento debe poder llegar a la mutacion.
    confirmCall = deferred<boolean>();
    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    confirmCall.resolve(true);
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(2));
  });

  it("los estados terminales no ofrecen transiciones", () => {
    setup("Entregado");

    expect(screen.getByText(/estado terminal/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Marcar/ }),
    ).not.toBeInTheDocument();
  });

  it("sigue ofreciendo transiciones si el estado actual está desactivado", () => {
    // Un pedido puede estar en un estado que se desactivó después: el
    // catálogo lo incluye con sus transiciones para no dejarlo trabado.
    setup("En preparación");

    expect(
      screen.getByRole("button", { name: "Marcar Listo para entregar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });
});
