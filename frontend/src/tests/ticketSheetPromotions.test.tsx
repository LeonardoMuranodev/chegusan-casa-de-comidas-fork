import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import TicketSheet from "../components/ticket/TicketSheet";
import type { OrderDto } from "../services/orders";

const baseOrder = {
  id: "12345678-1234-1234-1234-123456789012",
  total: 1775,
  discount: 225,
  currentStatus: "Confirmado",
  paymentMethod: "Efectivo",
  creationDate: "2026-10-28T12:00:00.000Z",
  createdAt: "2026-10-28T12:00:00.000Z",
  updatedAt: "2026-10-28T12:00:00.000Z",
  orderDetails: [
    {
      id: "detail-1",
      quantity: 2,
      unitPrice: 1000,
      product: { id: "product-1", name: "Hamburguesa", price: 1000 },
    },
  ],
  appliedPromotions: [
    {
      id: "order-promo-1",
      promotionId: "promo-1",
      promotionName: "15% en comidas",
      promotionType: "off_15",
      discountPercent: 15,
      discountAmount: 225,
      source: "line",
      units: 2,
    },
  ],
} as unknown as OrderDto;

describe("TicketSheet promociones aplicadas", () => {
  it("detalla las promociones aplicadas sobre el fondo blanco", () => {
    render(<TicketSheet order={baseOrder} pedidoId={baseOrder.id} />);

    expect(
      screen.getByRole("list", { name: "Promociones aplicadas" }),
    ).toBeInTheDocument();
    expect(screen.getByText("15% en comidas")).toBeInTheDocument();
    expect(screen.getByText(/15% OFF · 2 u\./)).toBeInTheDocument();
    expect(screen.getByText("− AR$ 225")).toBeInTheDocument();
    expect(screen.getByText("Descuentos (promos)")).toBeInTheDocument();
  });

  it("mantiene el descuento genérico en pedidos históricos sin detalle", () => {
    render(
      <TicketSheet
        order={{ ...baseOrder, appliedPromotions: undefined }}
        pedidoId={baseOrder.id}
      />,
    );

    expect(screen.getByText("Descuentos (promos)")).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Promociones aplicadas" }),
    ).not.toBeInTheDocument();
  });

  it("muestra la observación del pedido", () => {
    const observations = "Entregar en portería, tocar timbre 3B";
    render(
      <TicketSheet
        order={{ ...baseOrder, observations }}
        pedidoId={baseOrder.id}
      />,
    );

    expect(screen.getByText("OBSERVACIONES")).toBeInTheDocument();
    expect(screen.getByText(observations)).toBeInTheDocument();
  });

  it("no muestra observaciones cuando el pedido no tiene", () => {
    render(<TicketSheet order={baseOrder} pedidoId={baseOrder.id} />);

    expect(screen.queryByText("OBSERVACIONES")).not.toBeInTheDocument();
  });
});
