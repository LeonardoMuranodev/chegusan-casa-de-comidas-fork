import { Clock, Percent, Tag, UtensilsCrossed } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PROMOTION_TYPE_LABELS, PromotionType } from "../../types/promotion";
import Badge from "../ui/Badge";

const TYPE_VARIANTS: Record<
  PromotionType,
  "primary" | "violet" | "sun" | "blue"
> = {
  two_for_one: "primary",
  off_15: "violet",
  happy_hour: "sun",
  combo: "blue",
};

const TYPE_ICONS: Record<PromotionType, LucideIcon> = {
  two_for_one: Tag,
  off_15: Percent,
  happy_hour: Clock,
  combo: UtensilsCrossed,
};

export default function PromotionBadge({ type }: { type: PromotionType }) {
  const Icon = TYPE_ICONS[type];
  return (
    <Badge
      variant={TYPE_VARIANTS[type]}
      className="inline-flex items-center gap-1 whitespace-nowrap"
    >
      <Icon className="w-3.5 h-3.5" />
      {PROMOTION_TYPE_LABELS[type]}
    </Badge>
  );
}
