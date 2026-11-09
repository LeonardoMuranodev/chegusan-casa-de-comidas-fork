import type { AppliedPromotionDto } from "../../services/orders";
import {
  PROMOTION_TYPE_LABELS,
  type PromotionType,
} from "../../types/promotion";
import { formatCurrency } from "../../utils/format";

type Props = {
  promotions?: AppliedPromotionDto[] | null;
  className?: string;
  /** `light` se usa sobre el fondo blanco del ticket imprimible. */
  tone?: "dark" | "light";
};

const TONE_STYLES = {
  dark: {
    item: "text-white/70",
    name: "text-white/90",
    meta: "text-white/40",
    amount: "text-emerald-400/90",
  },
  light: {
    item: "text-ink/70",
    name: "text-ink",
    meta: "text-ink/50",
    amount: "text-emerald-700",
  },
} as const;

const typeLabel = (type: string): string =>
  PROMOTION_TYPE_LABELS[type as PromotionType] ?? type;

/**
 * Desglose de las promociones congeladas al momento de la compra. Los pedidos
 * históricos no tienen detalle y la pantalla conserva el descuento genérico.
 */
export default function AppliedPromotionsList({
  promotions,
  className = "",
  tone = "dark",
}: Props) {
  if (!promotions || promotions.length === 0) return null;
  const styles = TONE_STYLES[tone];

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
          <span className={styles.item}>
            <span className={styles.name}>{promotion.promotionName}</span>
            <span className={styles.meta}>
              {" "}
              · {typeLabel(promotion.promotionType)} · {promotion.units} u.
            </span>
          </span>
          <span
            className={`shrink-0 tabular-nums ${styles.amount}`}
          >
            − {formatCurrency(promotion.discountAmount)}
          </span>
        </li>
      ))}
    </ul>
  );
}
