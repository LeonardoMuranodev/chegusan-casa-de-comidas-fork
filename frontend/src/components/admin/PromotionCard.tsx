import { Pencil, Trash2, UtensilsCrossed } from "lucide-react";
import type { PromotionType } from "../../types/promotion";
import { formatTimeRange, formatValidDays } from "../../utils/promotion";
import PromotionBadge from "./PromotionBadge";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

interface PromotionCardProps {
  name: string;
  type: PromotionType;
  description?: string | null;
  validDays: number[];
  startTime: string;
  endTime: string;
  imageUrl?: string | null;
  isActive: boolean;
  showStatus?: boolean;
  live?: boolean;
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
  showStatus = true,
  live,
  onEdit,
  onDelete,
}: PromotionCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-6 bg-cream/5 backdrop-blur-xl border border-cream/13 h-full transition-colors ${
        isActive ? "hover:border-brand/40" : "opacity-75 grayscale-[0.4]"
      }`}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-brand/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />

      <div className="flex justify-between items-start mb-4">
        <PromotionBadge type={type} />
      </div>

      <div className="flex gap-4 items-center">
        <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface border border-cream/10 shrink-0 grid place-items-center">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="w-full h-full object-cover"
            />
          ) : (
            <UtensilsCrossed className="text-cream/40 w-6 h-6" />
          )}
        </div>
        <div className="min-w-0">
          <h4 className="font-display font-bold text-xl text-cream leading-tight mb-1 truncate">
            {name}
          </h4>
          <p className="text-sm text-cream/50 font-bold">
            Válido {formatValidDays(validDays)} •{" "}
            {formatTimeRange(startTime, endTime)}
          </p>
          {description && (
            <p className="text-xs text-cream/30 mt-1 line-clamp-1">
              {description}
            </p>
          )}
        </div>
      </div>

      {showStatus || live !== undefined || onEdit || onDelete ? (
        <div className="mt-6 flex justify-between items-center border-t border-cream/10 pt-4">
          <div className="flex items-center gap-2">
            {showStatus && (
              <Badge variant={isActive ? "primary" : "gray"}>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-cream/30"}`}
                />
                {isActive ? "Activa" : "Inactiva"}
              </Badge>
            )}
            {!showStatus && live !== undefined && (
              <Badge variant={live ? "primary" : "gray"}>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${live ? "bg-emerald-400" : "bg-cream/30"}`}
                />
                {live ? "Vigente ahora" : "Fuera de horario"}
              </Badge>
            )}
          </div>
          {onEdit || onDelete ? (
            <div className="flex items-center gap-2">
              {onEdit && (
                <Button onClick={onEdit} variant="primary">
                  <Pencil className="w-3.5 h-3.5" /> Editar
                </Button>
              )}
              {onDelete && (
                <Button
                  onClick={onDelete}
                  variant="primary"
                  size="icon"
                  aria-label="Eliminar"
                  title="Eliminar"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
