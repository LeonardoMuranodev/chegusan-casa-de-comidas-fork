import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, type RenderResult } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminOrderFilters from "../components/admin/AdminOrderFilters";
import { useOrderStatuses } from "../services/orderStatuses";
import { FALLBACK_ORDER_STATUSES } from "../services/orderStatuses";

vi.mock("../services/orderStatuses", async () => {
  const actual = await vi.importActual<
    typeof import("../services/orderStatuses")
  >("../services/orderStatuses");
  return { ...actual, useOrderStatuses: vi.fn() };
});

const mockedUseOrderStatuses = vi.mocked(useOrderStatuses);

// El filtro arma sus opciones desde el catálogo de estados (react-query): con
// el provider y el fallback se obtienen los 8 estados por defecto.
function renderWithQuery(ui: ReactNode): RenderResult {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

// El punto de color de cada estado debe coincidir con la variante que
// OrderBadge aplica a ese mismo estado. Si divergen, el filtro y la tabla
// cuentan historias distintas con el mismo color.
const EXPECTED_DOTS: [string, string][] = [
  ["Pendiente", "bg-gray-500"],
  ["Confirmado", "bg-blue-500"],
  ["En preparación", "bg-sun"],
  ["Listo para entregar", "bg-violet-500"],
  ["Despachado", "bg-brand"],
  ["En camino", "bg-indigo-500"],
  ["Entregado", "bg-emerald-500"],
  ["Cancelado", "bg-rose-500"],
];

async function openStatusDropdown() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Filtrar por estado" }));
  return user;
}

const noop = () => undefined;

function Filters({ status = "" }: { status?: string }) {
  return (
    <AdminOrderFilters
      status={status}
      branchId=""
      search=""
      searchInput=""
      onStatusChange={vi.fn()}
      onBranchChange={noop}
      onSearchInputChange={noop}
      onSearchSubmit={noop}
      branches={[]}
    />
  );
}

describe("AdminOrderFilters", () => {
  beforeEach(() => {
    // Por defecto todos los tests corren con el catálogo histórico (fallback).
    mockedUseOrderStatuses.mockReturnValue({
      data: FALLBACK_ORDER_STATUSES,
    } as never);
  });

  it.each(EXPECTED_DOTS)(
    "muestra el punto %s con el color de su badge",
    async (label, dotClass) => {
      renderWithQuery(<Filters />);
      await openStatusDropdown();

      const option = screen.getByRole("option", { name: label });
      const dot = option.querySelector("span[aria-hidden]");

      expect(dot).not.toBeNull();
      expect(dot?.className).toContain(dotClass);
    },
  );

  it("ofrece los 8 estados del catálogo más la opción de todos", async () => {
    renderWithQuery(<Filters />);
    await openStatusDropdown();

    for (const [label] of EXPECTED_DOTS) {
      expect(screen.getByRole("option", { name: label })).toBeInTheDocument();
    }
    expect(
      screen.getByRole("option", { name: "Todos los estados" }),
    ).toBeInTheDocument();
  });

  it("propaga el estado elegido al filtrar", async () => {
    const onStatusChange = vi.fn();
    renderWithQuery(
      <AdminOrderFilters
        status=""
        branchId=""
        search=""
        searchInput=""
        onStatusChange={onStatusChange}
        onBranchChange={noop}
        onSearchInputChange={noop}
        onSearchSubmit={noop}
        branches={[]}
      />,
    );
    const user = await openStatusDropdown();

    await user.click(screen.getByRole("option", { name: "Cancelado" }));

    expect(onStatusChange).toHaveBeenCalledWith("Cancelado");
  });

  it("muestra el punto también en el disparador con la opción elegida", async () => {
    renderWithQuery(<Filters status="En camino" />);

    const trigger = screen.getByRole("button", { name: "Filtrar por estado" });
    const dot = trigger.querySelector("span[aria-hidden]");

    expect(dot?.className).toContain("bg-indigo-500");
  });

  it("no ofrece estados desactivados en el filtro", async () => {
    // Un estado desactivado no se ofrece como filtro nuevo, aunque siga en
    // el catálogo para que los pedidos parados en él puedan avanzar.
    mockedUseOrderStatuses.mockReturnValue({
      data: FALLBACK_ORDER_STATUSES.map((status) =>
        status.name === "En preparación"
          ? { ...status, isActive: false }
          : status,
      ),
    } as never);

    renderWithQuery(<Filters />);
    await openStatusDropdown();

    expect(screen.queryByRole("option", { name: "En preparación" })).toBeNull();
    expect(
      screen.getByRole("option", { name: "Confirmado" }),
    ).toBeInTheDocument();
  });
});
