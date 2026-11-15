import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminTableShell from "../components/ui/AdminTableShell";

describe("AdminTableShell", () => {
  it("muestra el skeleton de carga cuando isLoading es true", () => {
    render(
      <AdminTableShell
        isLoading={true}
        error={null}
        onRetry={vi.fn()}
        isEmpty={false}
        tableAriaLabel="Prueba"
        header={<div>Header</div>}
      >
        <div>Content</div>
      </AdminTableShell>
    );

    expect(screen.getByRole("status", { name: "Cargando…" })).toBeInTheDocument();
  });

  it("muestra ErrorState y permite reintentar cuando hay un error", async () => {
    const handleRetry = vi.fn();
    render(
      <AdminTableShell
        isLoading={false}
        error={new Error("Fallo de red")}
        onRetry={handleRetry}
        isEmpty={false}
        tableAriaLabel="Prueba"
        header={<div>Header</div>}
      >
        <div>Content</div>
      </AdminTableShell>
    );

    expect(screen.getByText("Error al cargar datos")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /reintentar/i });
    await userEvent.click(retryBtn);
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it("muestra EmptyState cuando isEmpty es true", () => {
    render(
      <AdminTableShell
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        isEmpty={true}
        emptyTitle="No hay resultados"
        emptyDescription="Intentá con otro filtro"
        tableAriaLabel="Prueba"
        header={<div>Header</div>}
      >
        <div>Content</div>
      </AdminTableShell>
    );

    expect(screen.getByText("No hay resultados")).toBeInTheDocument();
    expect(screen.getByText("Intentá con otro filtro")).toBeInTheDocument();
  });

  it("renderiza la tabla con su header y children cuando hay datos", () => {
    render(
      <AdminTableShell
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        isEmpty={false}
        tableAriaLabel="Categorías de prueba"
        header={<div role="row"><span>Columna 1</span></div>}
      >
        <div role="row"><span>Fila 1</span></div>
      </AdminTableShell>
    );

    const table = screen.getByRole("table", { name: "Categorías de prueba" });
    expect(table).toBeInTheDocument();
    expect(screen.getByText("Columna 1")).toBeInTheDocument();
    expect(screen.getByText("Fila 1")).toBeInTheDocument();
  });
});
