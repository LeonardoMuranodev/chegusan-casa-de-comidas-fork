import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import RowActions from "../components/ui/RowActions";

const originalInnerHeight = window.innerHeight;

function mockTriggerRect(rect: Partial<DOMRect>) {
  const base: DOMRect = {
    x: 300,
    y: 100,
    width: 36,
    height: 36,
    top: 100,
    right: 336,
    bottom: 136,
    left: 300,
    toJSON: () => ({}),
    ...rect,
  };
  return vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue(base);
}

function renderMenu() {
  render(
    <MemoryRouter>
      <RowActions
        label="Acciones de Rodri Leonel"
        items={[{ label: "Desactivar", danger: true, onClick: vi.fn() }]}
      />
    </MemoryRouter>,
  );
}

function menuStyle() {
  const menu = screen.getByRole("menu");
  return {
    el: menu,
    top: parseFloat(menu.style.top),
    left: parseFloat(menu.style.left),
    height: 1 * 36 + 12,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  Object.defineProperty(window, "innerHeight", {
    value: originalInnerHeight,
    configurable: true,
    writable: true,
  });
});

describe("RowActions — posicionamiento del menú en el viewport", () => {
  it("abre hacia arriba cuando la fila está en el borde inferior", async () => {
    Object.defineProperty(window, "innerHeight", {
      value: 400,
      configurable: true,
      writable: true,
    });
    mockTriggerRect({ top: 340, bottom: 376, left: 300, right: 336 });
    renderMenu();

    await userEvent.click(
      screen.getByRole("button", { name: "Acciones de Rodri Leonel" }),
    );

    const { top, height } = menuStyle();
    expect(top).toBe(340 - height - 4);
    expect(top + height).toBeLessThanOrEqual(400);
    expect(top).toBeLessThan(376);
  });

  it("mantiene la apertura hacia abajo cuando hay espacio", async () => {
    Object.defineProperty(window, "innerHeight", {
      value: 768,
      configurable: true,
      writable: true,
    });
    mockTriggerRect({ top: 100, bottom: 136, left: 100, right: 136 });
    renderMenu();

    await userEvent.click(
      screen.getByRole("button", { name: "Acciones de Rodri Leonel" }),
    );

    const { top } = menuStyle();
    expect(top).toBe(140);
  });

  it("hace clamp cuando ni arriba ni abajo cabe completo", async () => {
    Object.defineProperty(window, "innerHeight", {
      value: 60,
      configurable: true,
      writable: true,
    });
    mockTriggerRect({ top: 10, bottom: 46, left: 100, right: 136 });
    renderMenu();

    await userEvent.click(
      screen.getByRole("button", { name: "Acciones de Rodri Leonel" }),
    );

    const { el, top, height } = menuStyle();
    expect(top).toBeGreaterThanOrEqual(4);
    expect(top + height).toBeLessThanOrEqual(60);
    expect(el).toBeInTheDocument();
  });

  it("expone Desactivar dentro del menú reubicado", async () => {
    Object.defineProperty(window, "innerHeight", {
      value: 400,
      configurable: true,
      writable: true,
    });
    mockTriggerRect({ top: 340, bottom: 376, left: 300, right: 336 });
    renderMenu();

    await userEvent.click(
      screen.getByRole("button", { name: "Acciones de Rodri Leonel" }),
    );

    const item = screen.getByRole("menuitem", { name: "Desactivar" });
    expect(item).toBeInTheDocument();

    const { top, height } = menuStyle();
    expect(top + height).toBeLessThanOrEqual(400);
  });
});
