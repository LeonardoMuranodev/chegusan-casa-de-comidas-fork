import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConfirmDialog from "../components/ui/ConfirmDialog";

describe("ConfirmDialog", () => {
  it("renderiza un solo botón cuando cancelLabel es null", () => {
    render(
      <ConfirmDialog
        title="Aviso"
        message="La operación terminó."
        cancelLabel={null}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Confirmar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancelar" }),
    ).not.toBeInTheDocument();
  });

  it("usa el botón destructivo cuando tone es danger", () => {
    render(
      <ConfirmDialog
        tone="danger"
        title="Eliminar promoción"
        message="¿Seguro?"
        confirmLabel="Eliminar"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveClass(
      "bg-red-600",
    );
  });

  it("deshabilita las acciones y muestra busyLabel mientras procesa", () => {
    render(
      <ConfirmDialog
        busy
        busyLabel="Eliminando..."
        title="Eliminar"
        message="¿Seguro?"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Eliminando..." }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  });

  it("dispara onConfirm y onCancel", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        title="Eliminar"
        message="¿Seguro?"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("no confirma cuando confirmDisabled está activo", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        confirmDisabled
        title="Motivo"
        message="Indicá el motivo."
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
