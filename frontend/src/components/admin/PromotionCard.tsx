import { Pencil, Trash2, UtensilsCrossed } from "lucide-react";
import type { PromotionType } from "../../types/promotion";
import { formatTimeRange, formatValidDays } from "../../utils/promotion";
import PromotionBadge from "./PromotionBadge";

interface PromotionCardProps {
  name: string;
  type: PromotionType;
  description?: string | null;
  validDays: number[];
  startTime: string;
  endTime: string;
  imageUrl?: string | null;
  isActive: boolean;
  productsCount?: number;
  onEdit?: () => void;
  onDelete?: () => void;
}

export default function PromotionCard({
  name,
  type,
  description,
  validDays,
  startTime,
  endTime,
  imageUrl,
  isActive,
  productsCount,
  onEdit,
  onDelete,
}: PromotionCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-6 bg-cream/5 backdrop-blur-xl border border-cream/13 transition-colors ${
        isActive ? "hover:border-brand/40" : "opacity-75 grayscale-[0.4]"
      }`}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-brand/10 rounded-full blur-[40px] -mr-10 -mt-10 pointer-events-none" />

      <div className="flex justify-between items-start mb-4">
        <PromotionBadge type={type} />
      </div>

      <div className="flex gap-4 items-center">
        <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface border border-cream/10 flex-shrink-0 grid place-items-center">
          {imageUrl ? (
            <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
          ) : (
            <UtensilsCrossed className="text-cream/40 w-6 h-6" />
          )}
        </div>
        <div className="min-w-0">
          <h4 className="font-display font-bold text-xl text-cream leading-tight mb-1 truncate">{name}</h4>
          <p className="text-sm text-cream/50 font-bold">
            Válido {formatValidDays(validDays)} • {formatTimeRange(startTime, endTime)}
          </p>
          {description && (
            <p className="text-xs text-cream/30 mt-1 line-clamp-1">{description}</p>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-between items-center border-t border-cream/10 pt-4">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-12 font-bold border ${
              isActive
                ? "bg-emerald-500/15 text-emerald border-emerald-500/30"
                : "bg-cream/5 text-cream/40 border-cream/15"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-cream/30"}`} />
            {isActive ? "Activa" : "Inactiva"}
          </span>
          <span className="text-sm text-cream/50 font-bold">
            {productsCount ? `${productsCount} producto${productsCount === 1 ? "" : "s"}` : "Sin productos"}
          </span>
        </div>
        {onEdit || onDelete ? (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                onClick={onEdit}
                className="px-4 py-2 rounded-full bg-cyan/10 border border-cyan/30 text-cyan hover:bg-cyan hover:text-black transition-colors text-[13px] font-bold flex items-center gap-2 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/40 hover:text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                title="Eliminar"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}