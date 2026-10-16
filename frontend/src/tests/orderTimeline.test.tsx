import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, type RenderResult } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import OrderStatusTimeline from "../components/seguimiento/OrderStatusTimeline";
import { useOrderStatuses } from "../services/orderStatuses";
import { FALLBACK_ORDER_STATUSES } from "../services/orderStatuses";
import type { PedidoEstado } from "../types/pedido";

vi.mock("../services/orderStatuses", async () => {
  const actual = await vi.importActual<
    typeof import("../services/orderStatuses")
  >("../services/orderStatuses");
  return { ...actual, useOrderStatuses: vi.fn() };
});

const mockedUseOrderStatuses = vi.mocked(useOrderStatuses);

// El timeline consume el catálogo de estados via react-query: se lo envuelve en
// un provider con el fallback (el request a /order-statuses se resuelve con la
// lista por defecto igual que en producción cuando el backend no responde).
function renderWithQuery(ui: ReactNode): RenderResult {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

const FLOW: PedidoEstado[] = [
  "Pendiente",
  "Confirmado",
  "En preparación",
  "Listo para entregar",
  "Despachado",
  "En camino",
  "Entregado",
];

const history = (
  pairs: [PedidoEstado, string][],
): { status: PedidoEstado; dateTime: string }[] =>
  pairs.map(([status, dateTime]) => ({ status, dateTime }));

// "Pendiente" es a la vez el nombre del primer estado y la descripcion de los
// atenuados, asi que las consultas por texto plano son ambiguas. Se consulta por
// estructura: los pasos atenuados llevan opacity-40 y el actual aria-current.
const mutedLabels = () =>
  Array.from(document.querySelectorAll("li.opacity-40")).map((li) => li.textContent ?? "");

const currentLabels = () =>
  Array.from(document.querySelectorAll('li[aria-current="step"]')).map(
    (li) => li.textContent ?? "",
  );

const PAIRS_TO_DISPATCHED: [PedidoEstado, string][] = [
  ["Pendiente", "2026-09-20T12:00:00.000Z"],
  ["Confirmado", "2026-09-20T12:00:00.001Z"],
  ["En preparación", "2026-09-20T12:05:00.000Z"],
  ["Listo para entregar", "2026-09-20T12:20:00.000Z"],
  ["Despachado", "2026-09-20T12:25:00.000Z"],
];

const PAIRS_TO_ON_THE_WAY: [PedidoEstado, string][] = [
  ...PAIRS_TO_DISPATCHED,
  ["En camino", "2026-09-20T12:40:00.000Z"],
];

const PAIRS_TO_DELIVERED: [PedidoEstado, string][] = [
  ...PAIRS_TO_ON_THE_WAY,
  ["Entregado", "2026-09-20T12:55:00.000Z"],
];

describe("OrderStatusTimeline", () => {
  beforeEach(() => {
    // Por defecto todos los tests corren con el catálogo histórico (fallback).
    mockedUseOrderStatuses.mockReturnValue({
      data: FALLBACK_ORDER_STATUSES,
    } as never);
  });

  it("muestra el flujo completo con los estados futuros atenuados", () => {
    renderWithQuery(
      <OrderStatusTimeline
        currentStatus="Despachado"
        statusHistories={history(PAIRS_TO_DISPATCHED)}
      />,
    );

    for (const state of FLOW) {
      expect(screen.getAllByText(state).length).toBeGreaterThan(0);
    }

    expect(screen.getAllByText("Completado")).toHaveLength(4);
    expect(currentLabels()).toHaveLength(1);
    expect(currentLabels()[0]).toContain("Despachado");

    // Solo "En camino" y "Entregado" quedan por alcanzar.
    expect(mutedLabels()).toHaveLength(2);
    expect(mutedLabels().join("|")).toContain("En camino");
    expect(mutedLabels().join("|")).toContain("Entregado");
    expect(mutedLabels().join("|")).not.toContain("Despachado");
  });

  it("no deja pasos atenuados cuando el flujo esta completo", () => {
    renderWithQuery(
      <OrderStatusTimeline
        currentStatus="Entregado"
        statusHistories={history(PAIRS_TO_DELIVERED)}
      />,
    );

    for (const state of FLOW) {
      expect(screen.getAllByText(state).length).toBeGreaterThan(0);
    }

    expect(screen.getAllByText("Completado")).toHaveLength(6);
    expect(currentLabels()).toHaveLength(1);
    expect(currentLabels()[0]).toContain("Entregado");
    expect(mutedLabels()).toHaveLength(0);
  });

  it("en un pedido cancelado muestra solo los estados alcanzados y no los futuros", () => {
    renderWithQuery(
      <OrderStatusTimeline
        currentStatus="Cancelado"
        statusHistories={history([
          ["Pendiente", "2026-09-20T12:00:00.000Z"],
          ["Confirmado", "2026-09-20T12:00:00.001Z"],
          ["En preparación", "2026-09-20T12:05:00.000Z"],
          ["Cancelado", "2026-09-20T12:10:00.000Z"],
        ])}
      />,
    );

    expect(screen.getByText("Cancelado")).toBeInTheDocument();
    expect(screen.getByText("En preparación")).toBeInTheDocument();

    // Cancelar corta el flujo: los estados nunca alcanzados no se renderizan.
    for (const absent of [
      "Listo para entregar",
      "Despachado",
      "En camino",
      "Entregado",
    ]) {
      expect(screen.queryByText(absent)).not.toBeInTheDocument();
    }

    expect(screen.getAllByText("Completado")).toHaveLength(3);
    expect(currentLabels()).toHaveLength(1);
    expect(currentLabels()[0]).toContain("Cancelado");
    expect(mutedLabels()).toHaveLength(0);
  });

  it("no muestra el tiempo estimado inventado", () => {
    renderWithQuery(
      <OrderStatusTimeline
        currentStatus="En camino"
        statusHistories={history(PAIRS_TO_ON_THE_WAY)}
      />,
    );

    expect(document.body.textContent).not.toContain("⏱");
    expect(document.body.textContent).not.toMatch(/18\s*[–-]\s*25/);
  });

  it("muestra la direccion de sucursal solo en el estado actual", () => {
    renderWithQuery(
      <OrderStatusTimeline
        currentStatus="En camino"
        branchAddress="Av. Corrientes 1234"
        statusHistories={history(PAIRS_TO_ON_THE_WAY)}
      />,
    );

    expect(screen.getByText("Av. Corrientes 1234")).toBeInTheDocument();
  });

  it("devuelve un estado de carga cuando no hay historial", () => {
    renderWithQuery(<OrderStatusTimeline currentStatus="Confirmado" statusHistories={[]} />);

    expect(screen.getByText("Cargando estados...")).toBeInTheDocument();
  });

  it("muestra el estado actual aunque esté desactivado en el catálogo", () => {
    // "En preparación" se desactivó mientras el pedido lo tenía: no es un
    // paso del flujo nuevo, pero el pedido sigue ahí y hay que verlo.
    mockedUseOrderStatuses.mockReturnValue({
      data: FALLBACK_ORDER_STATUSES.map((status) =>
        status.name === "En preparación"
          ? { ...status, isActive: false }
          : status,
      ),
    } as never);

    renderWithQuery(
      <OrderStatusTimeline
        currentStatus="En preparación"
        statusHistories={history([
          ["Pendiente", "2026-09-20T12:00:00.000Z"],
          ["Confirmado", "2026-09-20T12:00:00.001Z"],
          ["En preparación", "2026-09-20T12:05:00.000Z"],
        ])}
      />,
    );

    // El estado inactivado figura como actual...
    expect(currentLabels()).toHaveLength(1);
    expect(currentLabels()[0]).toContain("En preparación");
    // ...pero no arrastra los pasos posteriores: sigue fuera del flujo.
    expect(screen.queryByText("Listo para entregar")).not.toBeInTheDocument();
    expect(screen.queryByText("Entregado")).not.toBeInTheDocument();
  });
});
