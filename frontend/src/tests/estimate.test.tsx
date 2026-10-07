import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import EstimateCountdown from "../components/seguimiento/EstimateCountdown";
import EstimatePreview from "../components/carrito/EstimatePreview";
import type { OrderDto } from "../services/orders";
import {
  countdownText,
  formatEtaTime,
  isActiveOrder,
  minutesUntilDelivery,
} from "../utils/estimate";

const isoIn = (minutes: number) =>
  new Date(Date.now() + minutes * 60_000).toISOString();

const baseOrder = {
  id: "order-1",
  total: 1000,
  discount: 0,
  paymentMethod: "Efectivo",
  creationDate: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
} as OrderDto;

describe("estimate utils", () => {
  it("cuenta minutos con techo y null sin ETA", () => {
    expect(minutesUntilDelivery(null)).toBeNull();
    expect(minutesUntilDelivery("no-fecha")).toBeNull();
    expect(minutesUntilDelivery(isoIn(25))).toBe(25);
    expect(minutesUntilDelivery(isoIn(-2))).toBeLessThanOrEqual(0);
  });

  it("muestra solo minutos y 'llega pronto' en cero", () => {
    expect(countdownText(25)).toBe("Llega en 25 min");
    expect(countdownText(1)).toBe("Llega en 1 min");
    expect(countdownText(0)).toBe("Llega pronto");
    expect(countdownText(-5)).toBe("Llega pronto");
    expect(countdownText(null)).toBe("");
  });

  it("solo los pedidos no terminales llevan badge", () => {
    expect(isActiveOrder("Confirmado")).toBe(true);
    expect(isActiveOrder("En camino")).toBe(true);
    expect(isActiveOrder("Entregado")).toBe(false);
    expect(isActiveOrder("Cancelado")).toBe(false);
  });

  it("formatea la hora del ETA", () => {
    expect(formatEtaTime(null)).toBeNull();
    expect(formatEtaTime(isoIn(30))).toMatch(/\d{1,2}:\d{2}/);
  });
});

describe("EstimateCountdown", () => {
  it("muestra countdown en minutos para delivery activo", () => {
    render(
      <EstimateCountdown
        order={{
          ...baseOrder,
          currentStatus: "Confirmado",
          estimatedPrepMin: 15,
          estimatedTripMin: 20,
          estimatedDeliveryAt: isoIn(35),
        }}
      />,
    );
    expect(screen.getByText("Llega en 35 min")).toBeInTheDocument();
  });

  it("usa wording de retiro sin viaje", () => {
    render(
      <EstimateCountdown
        order={{
          ...baseOrder,
          currentStatus: "Confirmado",
          estimatedPrepMin: 10,
          estimatedTripMin: null,
          estimatedDeliveryAt: isoIn(10),
        }}
      />,
    );
    expect(screen.getByText("Listo en ~10 min")).toBeInTheDocument();
  });

  it("muestra 'llega pronto' al llegar a cero", () => {
    render(
      <EstimateCountdown
        order={{
          ...baseOrder,
          currentStatus: "En camino",
          estimatedPrepMin: 15,
          estimatedTripMin: 20,
          estimatedDeliveryAt: isoIn(-1),
        }}
      />,
    );
    expect(screen.getByText("Llega pronto")).toBeInTheDocument();
  });

  it("no renderiza en terminales ni sin estimación", () => {
    const { container: delivered } = render(
      <EstimateCountdown
        order={{ ...baseOrder, currentStatus: "Entregado", estimatedDeliveryAt: isoIn(5) }}
      />,
    );
    expect(delivered).toBeEmptyDOMElement();
    const { container: noEta } = render(
      <EstimateCountdown
        order={{ ...baseOrder, currentStatus: "Confirmado", estimatedDeliveryAt: null }}
      />,
    );
    expect(noEta).toBeEmptyDOMElement();
  });
});

describe("EstimatePreview", () => {
  it("muestra skeleton cargando y total con desglose", () => {
    const { rerender } = render(<EstimatePreview isLoading={true} />);
    expect(screen.getByLabelText("Calculando tiempo de entrega…")).toBeInTheDocument();

    rerender(
      <EstimatePreview
        isLoading={false}
        estimate={{
          branchId: "b1",
          prepMinutes: 15,
          tripMinutes: 20,
          totalMinutes: 35,
          estimatedDeliveryAt: isoIn(35),
        }}
      />,
    );
    expect(screen.getByText(/~35 min/)).toBeInTheDocument();
  });

  it("no renderiza sin estimación ni errores", () => {
    const { container } = render(<EstimatePreview isLoading={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
