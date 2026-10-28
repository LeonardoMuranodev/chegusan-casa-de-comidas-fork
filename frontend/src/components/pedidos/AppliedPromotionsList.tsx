import type { AppliedPromotionDto } from "../../services/orders";
import {
  PROMOTION_TYPE_LABELS,
  type PromotionType,
} from "../../types/promotion";
import { formatPrice } from "../../utils/format";

type Props = {
  promotions?: AppliedPromotionDto[] | null;
  className?: string;
};

const typeLabel = (type: string): string =>
  PROMOTION_TYPE_LABELS[type as PromotionType] ?? type;

/**
 * Desglose de las promociones congeladas al momento de la compra. Los pedidos
 * históricos no tienen detalle y la pantalla conserva el descuento genérico.
 */
export default function AppliedPromotionsList({
  promotions,
  className = "",
}: Props) {
  if (!promotions || promotions.length === 0) return null;

  return (
    <ul
      aria-label="Promociones aplicadas"
      className={`grid gap-1 text-xs ${className}`}
    >
      {promotions.map((promotion) => (
        <li
          key={promotion.id}
          className="flex items-start justify-between gap-3"
        >
          <span className="text-white/70">
            <span className="text-white/90">{promotion.promotionName}</span>
            <span className="text-white/40">
              {" "}
              · {typeLabel(promotion.promotionType)} · {promotion.units} u.
            </span>
          </span>
          <span className="shrink-0 tabular-nums text-emerald-400/90">
            − AR$ {formatPrice(promotion.discountAmount)}
          </span>
        </li>
      ))}
    </ul>
  );
}
