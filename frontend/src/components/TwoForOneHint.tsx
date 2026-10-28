import { Percent } from "lucide-react";
import type { TwoForOneHintInfo } from "../utils/promotion";

interface TwoForOneHintProps {
  hint: TwoForOneHintInfo;
  className?: string;
}

export default function TwoForOneHint({
  hint,
  className = "",
}: TwoForOneHintProps) {
  return (
    <div
      role="status"
      className={`flex items-start gap-2 rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-cream/80 ${className}`}
    >
      <Percent
        className="mt-0.5 h-4 w-4 shrink-0 text-brand"
        aria-hidden="true"
      />
      <span>
        Agregá {hint.missingUnits} más y accedés a un{" "}
        <strong className="font-bold text-brand">
          {hint.discountPercent}% de descuento
        </strong>{" "}
        (2x1).
      </span>
    </div>
  );
}
