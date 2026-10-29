import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import AppliedPromotionsList from "../components/pedidos/AppliedPromotionsList";
import type { AppliedPromotionDto } from "../services/orders";

const promotions: AppliedPromotionDto[] = [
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
  {
    id: "order-promo-2",
    promotionId: null,
    promotionName: "Combo del día",
    promotionType: "combo",
    discountPercent: 20,
    discountAmount: 400,
    source: "combo",
    units: 3,
  },
];

describe("AppliedPromotionsList", () => {
  it("muestra nombre, tipo, unidades e importe de cada promoción", () => {
    render(<AppliedPromotionsList promotions={promotions} />);

    expect(
      screen.getByRole("list", { name: "Promociones aplicadas" }),
    ).toBeInTheDocument();
    expect(screen.getByText("15% en comidas")).toBeInTheDocument();
    expect(screen.getByText(/15% OFF · 2 u\./)).toBeInTheDocument();
    expect(screen.getByText("− AR$ 225")).toBeInTheDocument();
    expect(screen.getByText("Combo del día")).toBeInTheDocument();
    expect(screen.getByText(/COMBO · 3 u\./)).toBeInTheDocument();
    expect(screen.getByText("− AR$ 400")).toBeInTheDocument();
  });

  it("no renderiza nada cuando el pedido no tiene promociones detalladas", () => {
    const { container } = render(<AppliedPromotionsList promotions={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
