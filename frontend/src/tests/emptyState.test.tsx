import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Store } from "lucide-react";
import EmptyState from "../components/ui/EmptyState";

describe("EmptyState", () => {
  it("expone el mensaje en un solo nodo con role status", () => {
    render(<EmptyState title="No hay productos para mostrar." />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(
      screen.getByText("No hay productos para mostrar."),
    ).toBeInTheDocument();
  });

  it("muestra descripción y acción en la variante panel", () => {
    render(
      <EmptyState
        variant="panel"
        title="No hay productos que mostrar"
        description="Probá con otro filtro."
        action={
          <button type="button">Crear producto</button>
        }
      />,
    );

    expect(screen.getByText("No hay productos que mostrar")).toBeInTheDocument();
    expect(screen.getByText("Probá con otro filtro.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Crear producto" }),
    ).toBeInTheDocument();
  });

  it("oculta el icono a lectores de pantalla", () => {
    const { container } = render(
      <EmptyState icon={Store} title="No hay sucursales activas" />,
    );

    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("usa un h2 cuando es grande y tiene descripción", () => {
    render(
      <EmptyState
        size="lg"
        title="No hay sucursales activas"
        description="Creá una sucursal para empezar."
      />,
    );

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "No hay sucursales activas",
    );
  });

  it("no renderiza descripción ni acción si no se pasan", () => {
    const { container } = render(<EmptyState title="Sin resultados" />);

    expect(container.querySelectorAll("p")).toHaveLength(1);
    expect(container.querySelector("button")).toBeNull();
  });
});
