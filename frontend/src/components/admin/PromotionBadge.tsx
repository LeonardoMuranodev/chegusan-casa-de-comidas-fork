import { Clock, Percent, Tag, UtensilsCrossed } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PROMOTION_TYPE_LABELS, PromotionType } from "../../types/promotion";

const TYPE_STYLES: Record<PromotionType, string> = {
  two_for_one: "bg-brand/15 text-brand border-brand/30",
  off_15: "bg-cream/10 text-cream/70 border-cream/25",
  happy_hour: "bg-sun/15 text-sun border-sun/30",
  combo: "bg-cyan/15 text-cyan border-cyan/30",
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
    <span
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] tracking-widest font-extrabold border whitespace-nowrap ${TYPE_STYLES[type]}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {PROMOTION_TYPE_LABELS[type]}
    </span>
  );
}