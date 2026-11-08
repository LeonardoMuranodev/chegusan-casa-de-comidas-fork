import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { ModalProvider, useModal } from "../context/ModalContext";

function Harness() {
  const { prompt } = useModal();
  const [result, setResult] = useState("sin resultado");

  return (
    <div>
      <button
        onClick={async () => {
          const value = await prompt({
            title: "Motivo de cancelación",
            message: "Indicá el motivo.",
            label: "Motivo",
            minLength: 15,
            maxLength: 250,
          });
          setResult(value ?? "cancelado");
        }}
      >
        Abrir
      </button>
      <p>Resultado: {result}</p>
    </div>
  );
}

function setup() {
  render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <ModalProvider>
            <Harness />
          </ModalProvider>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("ModalContext.prompt", () => {
  it("deshabilita confirmar con menos de 15 caracteres y lo habilita con 15", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    const field = screen.getByRole("textbox", { name: /Motivo/ });
    const confirm = screen.getByRole("button", { name: "Confirmar" });

    expect(confirm).toBeDisabled();

    await user.type(field, "12345678901234");
    expect(confirm).toBeDisabled();

    await user.type(field, "5");
    expect(confirm).toBeEnabled();
  });

  it("devuelve el motivo recortado al confirmar", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    await user.type(
      screen.getByRole("textbox", { name: /Motivo/ }),
      "  Motivo de cancelación válido  ",
    );
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(
      screen.getByText("Resultado: Motivo de cancelación válido"),
    ).toBeInTheDocument();
  });

  it("devuelve null si el usuario cancela", async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.getByText("Resultado: cancelado")).toBeInTheDocument();
  });
});
