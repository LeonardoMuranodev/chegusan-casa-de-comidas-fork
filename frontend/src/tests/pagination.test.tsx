import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Pagination from "../components/ui/Pagination";

type PaginationOverrides = Partial<Parameters<typeof Pagination>[0]>;

function renderPagination(overrides: PaginationOverrides = {}) {
  const props = {
    page: 2,
    totalPages: 3,
    total: 45,
    shown: 10,
    entityLabel: "pedidos",
    hrefForPage: (page: number) => `?page=${page}`,
    ...overrides,
  };

  return render(
    <MemoryRouter initialEntries={["/admin/pedidos?page=2"]}>
      <Pagination {...props} />
    </MemoryRouter>,
  );
}

describe("Pagination", () => {
  it("muestra el rango y la página actual", () => {
    renderPagination();

    const nav = screen.getByRole("navigation", { name: "Paginación" });
    expect(nav).toHaveTextContent("Mostrando 11–20 de 45 pedidos");
    expect(nav).toHaveTextContent("Página 2 de 3");
  });

  it("calcula el rango de la última página con los items mostrados", () => {
    renderPagination({ page: 3, shown: 5 });

    const nav = screen.getByRole("navigation", { name: "Paginación" });
    expect(nav).toHaveTextContent("Mostrando 41–45 de 45 pedidos");
  });

  it("navega a la página anterior y siguiente", () => {
    renderPagination();

    expect(
      screen.getByRole("link", { name: "Página anterior" }).getAttribute("href"),
    ).toContain("page=1");
    expect(
      screen.getByRole("link", { name: "Página siguiente" }).getAttribute("href"),
    ).toContain("page=3");
  });

  it("deshabilita anterior en la primera página", () => {
    renderPagination({ page: 1 });

    expect(
      screen.queryByRole("link", { name: "Página anterior" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Página anterior")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(
      screen.getByRole("link", { name: "Página siguiente" }),
    ).toBeInTheDocument();
  });

  it("deshabilita siguiente en la última página", () => {
    renderPagination({ page: 3 });

    expect(
      screen.queryByRole("link", { name: "Página siguiente" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Página siguiente")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(
      screen.getByRole("link", { name: "Página anterior" }),
    ).toBeInTheDocument();
  });

  it("no renderiza nada cuando no hay resultados", () => {
    const { container } = renderPagination({ total: 0, shown: 0 });

    expect(container).toBeEmptyDOMElement();
  });
});
