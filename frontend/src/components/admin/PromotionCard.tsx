import { Eye, EyeOff, Pencil, Trash2, UtensilsCrossed } from "lucide-react";
import type { PromotionType } from "../../types/promotion";
import { PROMOTION_TYPE_LABELS } from "../../types/promotion";
import { formatTimeRange, formatValidDays } from "../../utils/promotion";
import Badge from "../ui/Badge";
import RowActions from "../ui/RowActions";
import type { RowActionItem } from "../ui/RowActions";

/** Color del puntito del tipo de promoción, alineado con los badges. */
const TYPE_SWATCH: Record<PromotionType, string> = {
  two_for_one: "bg-brand",
  off_15: "bg-violet-500",
  happy_hour: "bg-sun",
  combo: "bg-blue-500",
};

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
  branchName?: string | null;
  onEdit?: () => void;
  onToggleActive?: () => void;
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
  branchName,
  onEdit,
  onToggleActive,
  onDelete,
}: PromotionCardProps) {
  const showState = showStatus || live !== undefined;
  const stateOn = showStatus ? isActive : Boolean(live);
  const stateLabel = showStatus
    ? isActive
      ? "Activa"
      : "Inactiva"
    : live
      ? "Vigente ahora"
      : "Fuera de horario";

  const alcance =
    !branchName || branchName === "Global"
      ? "Todas las sucursales"
      : `Sucursal ${branchName}`;

  const actions: RowActionItem[] = [
    ...(onEdit
      ? [
          {
            label: "Editar",
            icon: <Pencil className="w-4 h-4" aria-hidden="true" />,
            onClick: onEdit,
          },
        ]
      : []),
    ...(onToggleActive
      ? [
          {
            label: isActive ? "Desactivar" : "Activar",
            icon: isActive ? (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" aria-hidden="true" />
            ),
            onClick: onToggleActive,
          },
        ]
      : []),
    ...(onDelete
      ? [
          {
            label: "Eliminar",
            icon: <Trash2 className="w-4 h-4" aria-hidden="true" />,
            danger: true,
            onClick: onDelete,
          },
        ]
      : []),
  ];

  return (
    <article
      className={`group relative flex min-h-[330px] flex-col overflow-hidden rounded-2xl border border-cream/12 bg-surface transition ${
        isActive ? "hover:border-brand/50" : ""
      }`}
    >
      {/* Imagen de fondo (decorativa: el nombre va como texto) */}
      <div aria-hidden="true" className="absolute inset-0 z-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className={`h-full w-full object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-105 ${
              isActive ? "" : "grayscale-[.85] brightness-[.8]"
            }`}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-deep to-surface text-cream/12">
            <UtensilsCrossed className="h-16 w-16" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Degradado para que el texto se lea sobre la foto */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background: isActive
            ? "linear-gradient(180deg, rgba(15,15,15,.72) 0%, rgba(15,15,15,.28) 26%, rgba(15,15,15,.55) 52%, rgba(15,15,15,.9) 78%, rgba(15,15,15,.97) 100%)"
            : "linear-gradient(180deg, rgba(15,15,15,.72) 0%, rgba(15,15,15,.5) 40%, rgba(15,15,15,.94) 100%)",
        }}
      />

      {/* Estado — arriba a la izquierda */}
      {showState && (
        <div className="absolute left-3.5 top-3.5 z-[4]">
          <Badge
            variant="gray"
            className={`inline-flex items-center gap-1.5 backdrop-blur-sm ${
              stateOn
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                : "border-cream/22 bg-surface/50 text-cream/65"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                stateOn ? "bg-emerald-400" : "bg-cream/30"
              }`}
            />
            {stateLabel}
          </Badge>
        </div>
      )}

      {/* Acciones — arriba a la derecha */}
      {actions.length > 0 && (
        <div className="absolute right-3.5 top-3.5 z-[4]">
          <RowActions label={`Acciones de ${name}`} items={actions} />
        </div>
      )}

      {/* Bloque tipográfico, anclado abajo */}
      <div className="relative z-[2] mt-auto flex w-full flex-col gap-3 p-[22px]">
        <div className="flex items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-cream/80">
          <span className={`h-2.5 w-2.5 rounded-[3px] ${TYPE_SWATCH[type]}`} />
          {PROMOTION_TYPE_LABELS[type]}
          {branchName && (
            <span className="tracking-[0.1em] text-cream/45">
              / {branchName}
            </span>
          )}
        </div>

        <h3
          className="line-clamp-2 font-display text-2xl font-bold leading-tight text-white [text-shadow:0_2px_16px_rgba(0,0,0,.5)]"
          title={name}
        >
          {name}
        </h3>

        {description && (
          <p
            className="line-clamp-2 text-xs leading-snug text-cream/65"
            title={description}
          >
            {description}
          </p>
        )}

        <div className="h-px bg-gradient-to-r from-cream/35 to-cream/5" />

        <div className="flex items-start justify-between gap-4">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-cream/50">
            Vigencia
          </span>
          <span className="flex flex-col items-end text-right">
            <span className="font-mono text-xs font-semibold tabular-nums text-cream/95">
              {formatValidDays(validDays)}
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-cream/65">
              {formatTimeRange(startTime, endTime)}
            </span>
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-cream/50">
            Alcance
          </span>
          <span className="text-right text-xs font-semibold text-cream/95">
            {alcance}
          </span>
        </div>
      </div>
    </article>
  );
}
