import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminOrderFilters from "../components/admin/AdminOrderFilters";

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
  it.each(EXPECTED_DOTS)(
    "muestra el punto %s con el color de su badge",
    async (label, dotClass) => {
      render(<Filters />);
      await openStatusDropdown();

      const option = screen.getByRole("option", { name: label });
      const dot = option.querySelector("span[aria-hidden]");

      expect(dot).not.toBeNull();
      expect(dot?.className).toContain(dotClass);
    },
  );

  it("ofrece los 8 estados del catálogo más la opción de todos", async () => {
    render(<Filters />);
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
    render(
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
    render(<Filters status="En camino" />);

    const trigger = screen.getByRole("button", { name: "Filtrar por estado" });
    const dot = trigger.querySelector("span[aria-hidden]");

    expect(dot?.className).toContain("bg-indigo-500");
  });
});
