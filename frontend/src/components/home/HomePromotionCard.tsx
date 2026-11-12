import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { PromotionType, PublicPromotion } from "../../types/promotion";
import { formatTimeRange, formatValidDays } from "../../utils/promotion";

/** Texto corto del sello circular (C4). */
const SHORT_LABELS: Record<PromotionType, string> = {
  two_for_one: "2X1",
  off_15: "15%",
  happy_hour: "HH",
  combo: "COMBO",
};

interface HomePromotionCardProps {
  promotion: PublicPromotion;
  /** Versión chica para la columna lateral del bento. */
  compact?: boolean;
}

export default function HomePromotionCard({
  promotion,
  compact = false,
}: HomePromotionCardProps) {
  const navigate = useNavigate();
  const isLive = promotion.isLive;

  const liveIndicator = isLive ? (
    <span className="inline-flex items-center gap-1.5 text-emerald-300">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400"
      />
      ahora
    </span>
  ) : null;

  const handleClick = () => {
    navigate(`/catalogo?promo=${promotion.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <article
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Ver productos de la promoción ${promotion.name}`}
      className={`
        group relative flex min-w-0 max-w-full cursor-pointer flex-col justify-between
        overflow-hidden rounded-2xl border border-brand/40 bg-cream/5 text-cream
        transition-colors duration-300 hover:border-brand/70 hover:bg-cream/8
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface
        ${compact ? "h-full p-5" : "p-6"}
      `}
    >
      {/* Glow rojo, mismo tratamiento que C7 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-brand opacity-25 blur-3xl"
      />

      <div className="relative flex items-start justify-between gap-4">
        <h3
          className={`
            min-w-0 flex-1 break-words font-display font-extrabold leading-[0.92] tracking-tight text-cream [overflow-wrap:anywhere]
            ${compact ? "text-xl" : "text-3xl sm:text-4xl lg:text-5xl"}
          `}
        >
          {promotion.name}
        </h3>

        <span
          className={`
            relative flex shrink-0 -rotate-6 flex-col items-center justify-center overflow-hidden
            rounded-full border border-dashed border-cream/50 text-center
            ${compact ? "h-16 w-16" : "h-24 w-24"}
          `}
        >
          {promotion.imageUrl && (
            <img
              src={promotion.imageUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
          )}
          <span
            className={`
              relative font-display font-extrabold leading-none text-cream
              ${compact ? "text-sm" : "text-xl"}
            `}
          >
            {SHORT_LABELS[promotion.type]}
          </span>
          {!compact && (
            <span className="relative mt-1 font-mono text-[8px] uppercase tracking-[0.2em] text-cream/70">
              promo
            </span>
          )}
        </span>
      </div>

      <div className="relative min-w-0">
        {promotion.description && !compact && (
          <p className="line-clamp-2 max-w-sm break-words text-sm text-cream/50 [overflow-wrap:anywhere]">
            {promotion.description}
          </p>
        )}

        {compact ? (
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-cream/45">
            <p className="flex flex-wrap items-center gap-x-1.5">
              <span>{formatTimeRange(promotion.startTime, promotion.endTime)}</span>
              {liveIndicator && (
                <>
                  <span aria-hidden="true">·</span>
                  {liveIndicator}
                </>
              )}
            </p>
            <p className="mt-1">{formatValidDays(promotion.validDays)}</p>
          </div>
        ) : (
          <p className="mt-4 flex flex-wrap items-center gap-x-2 font-mono text-[11px] uppercase tracking-[0.12em] text-cream/45">
            <span>{formatTimeRange(promotion.startTime, promotion.endTime)}</span>
            <span aria-hidden="true">—</span>
            <span>{formatValidDays(promotion.validDays)}</span>
            {liveIndicator && (
              <>
                <span aria-hidden="true">·</span>
                {liveIndicator}
              </>
            )}
          </p>
        )}

        <div
          className={`
            flex items-center justify-between border-t border-cream/10
            ${compact ? "mt-3 pt-3" : "mt-4 pt-4"}
          `}
        >
          <span className={`font-bold ${compact ? "text-xs" : "text-sm"}`}>
            Ver productos
          </span>
          <span
            className={`
              flex items-center justify-center rounded-md bg-cream text-ink
              transition-transform group-hover:translate-x-1
              ${compact ? "h-8 w-8" : "h-10 w-10"}
            `}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
