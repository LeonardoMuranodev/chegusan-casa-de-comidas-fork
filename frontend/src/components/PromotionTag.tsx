import PromotionBadge from "./admin/PromotionBadge";
import type { PublicPromotion } from "../types/promotion";

interface PromotionTagProps {
  promotions?: PublicPromotion[];
  className?: string;
}

export default function PromotionTag({
  promotions,
  className = "",
}: PromotionTagProps) {
  if (!promotions?.length) return null;

  const first = promotions[0];
  const extra = promotions.length - 1;

  return (
    <div
      className={`absolute top-4 left-4 z-10 flex items-center gap-1.5 ${className}`}
    >
      <PromotionBadge type={first.type} />
      {extra > 0 && (
        <span className="rounded-full bg-black/45 backdrop-blur-md px-2 py-1 text-xs font-bold text-white leading-none">
          +{extra}
        </span>
      )}
    </div>
  );
}
