import type { OrderDto } from "../../services/orders";
import { formatCurrency } from "../../utils/format";
import { customizationLabel, sortCustomizations } from "../../utils/customization";

type Customization = NonNullable<
  NonNullable<OrderDto["orderDetails"]>[number]["customizations"]
>[number];

/**
 * Personalizaciones de una línea de pedido (snapshot histórico, ordenadas
 * tamaño → sabor → extras → quitar).
 */
export default function CustomizationList({
  customizations,
  className = "text-xs text-white/60",
}: {
  customizations?: Customization[];
  className?: string;
}) {
  if (!customizations || customizations.length === 0) return null;
  return (
    <ul className={`mt-0.5 grid gap-0.5 ${className}`}>
      {sortCustomizations(customizations).map((customization, index) => (
        <li key={customization.optionId ?? `${customization.name}-${index}`}>
          {customizationLabel(customization)}
          {Number(customization.priceDelta) > 0 &&
            ` (+ ${formatCurrency(customization.priceDelta)})`}
        </li>
      ))}
    </ul>
  );
}
