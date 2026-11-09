import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import OrderBadge from "../components/pedidos/OrderBadge";
import {
  useOrderStatuses,
  type OrderStatusDto,
} from "../services/orderStatuses";

vi.mock("../services/orderStatuses", async () => {
  const actual = await vi.importActual<
    typeof import("../services/orderStatuses")
  >("../services/orderStatuses");
  return { ...actual, useOrderStatuses: vi.fn() };
});

const mockedUseOrderStatuses = vi.mocked(useOrderStatuses);

const makeStatus = (name: string, color: string | null): OrderStatusDto => ({
  id: name,
  name,
  color,
  sortOrder: 0,
  isTerminal: false,
  isCancellation: false,
  clientCancellable: false,
  isActive: true,
  isInitial: false,
  isCompleted: false,
  triggersDeliveryEta: false,
  isArchived: false,
  transitions: [],
});

function mockStatuses(...statuses: OrderStatusDto[]) {
  mockedUseOrderStatuses.mockReturnValue({ data: statuses } as never);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("OrderBadge", () => {
  it("mantiene el color de texto de la variante en los estados históricos", () => {
    mockStatuses(
      makeStatus("En preparación", "#FCD34D"),
      makeStatus("Confirmado", "#3B82F6"),
    );

    const { rerender } = render(<OrderBadge estado="En preparación" />);
    const light = screen.getByText("En preparación");
    expect(light).toHaveClass("text-ink");
    expect(light.style.color).toBe("");

    rerender(<OrderBadge estado="Confirmado" />);
    const dark = screen.getByText("Confirmado");
    expect(dark).toHaveClass("text-white");
    expect(dark.style.color).toBe("");
  });

  it("calcula el contraste para estados personalizados", () => {
    mockStatuses(
      makeStatus("Personalizado claro", "#FCD34D"),
      makeStatus("Personalizado oscuro", "#111827"),
    );

    // jsdom no resuelve las custom properties de index.css, así que se compara
    // el token elegido (ink sobre fondos claros, cream sobre oscuros).
    const { rerender } = render(<OrderBadge estado="Personalizado claro" />);
    expect(screen.getByText("Personalizado claro").style.color).toBe(
      "var(--color-ink)",
    );

    rerender(<OrderBadge estado="Personalizado oscuro" />);
    expect(screen.getByText("Personalizado oscuro").style.color).toBe(
      "var(--color-cream)",
    );
  });

  it("acepta colores hex de 3 y 8 dígitos en estados personalizados", () => {
    mockStatuses(
      makeStatus("Corto", "#FC0"),
      makeStatus("Con alpha", "#111827AA"),
    );

    const { rerender } = render(<OrderBadge estado="Corto" />);
    expect(screen.getByText("Corto").style.color).toBe("var(--color-ink)");

    rerender(<OrderBadge estado="Con alpha" />);
    expect(screen.getByText("Con alpha").style.color).toBe(
      "var(--color-cream)",
    );
  });
});
