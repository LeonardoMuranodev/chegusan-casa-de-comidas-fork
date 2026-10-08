import { Sun, Moon, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { PublicPromotion, PromotionType } from "../../types/promotion";
import { formatValidDays, formatTimeRange } from "../../utils/promotion";

const TYPE_COLORS: Record<PromotionType, { bg: string; border: string; glow: string; text: string }> = {
  two_for_one: { bg: "bg-brand/15", border: "border-brand/40", glow: "shadow-brand/30", text: "text-brand" },
  off_15: { bg: "bg-white/10", border: "border-white/20", glow: "shadow-white/20", text: "text-white" },
  happy_hour: { bg: "bg-sun/15", border: "border-sun/40", glow: "shadow-sun/30", text: "text-sun" },
  combo: { bg: "bg-cyan/15", border: "border-cyan/40", glow: "shadow-cyan/30", text: "text-cyan" },
};

const TYPE_LABELS: Record<PromotionType, string> = {
  two_for_one: "2x1",
  off_15: "15% OFF",
  happy_hour: "HAPPY HOUR",
  combo: "COMBO",
};

export default function HomePromotionCard({ promotion }: { promotion: PublicPromotion }) {
  const navigate = useNavigate();
  const colors = TYPE_COLORS[promotion.type];
  const isLive = promotion.isLive;

  const handleClick = () => {
    navigate(`/catalogo?promo=${promotion.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  };

  const dayLabels = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  return (
    <article
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Ver productos de la promoción ${promotion.name}`}
      className={`
        relative group overflow-hidden rounded-2xl
        bg-cream/5 backdrop-blur-xl
        ${colors.border} border
        transition-all duration-300 ease-out
        hover:-translate-y-1 hover:scale-[1.015] ${colors.glow}
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface
        cursor-pointer
        min-h-[280px]
        max-w-full
      `}
    >
      <div className="absolute inset-0 z-0">
        {promotion.imageUrl ? (
          <img
            src={promotion.imageUrl}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-surface flex items-center justify-center">
            <svg className="w-20 h-20 text-cream/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface/90 via-surface/20 to-transparent" />
        <div className={`absolute inset-0 ${colors.bg}`} />
      </div>

      <div className="relative z-10 p-6 h-full flex flex-col justify-between min-w-0 max-w-full">
        <div className="min-w-0 max-w-full">
          <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4">
            <span className={`
              inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider
              ${colors.text} ${colors.bg} border ${colors.border}
              shadow-sm
            `}>
              {TYPE_LABELS[promotion.type]}
            </span>
            {isLive && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shadow-emerald-500/20 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Vigente ahora
              </span>
            )}
          </div>

          <h3 className="font-display font-bold text-2xl sm:text-4xl lg:text-5xl text-cream leading-tight mt-4 tracking-tight break-words [overflow-wrap:anywhere] max-w-full">
            {promotion.name}
          </h3>

          {promotion.description && (
            <p className="mt-3 text-sm text-cream/70 line-clamp-2 max-w-full break-words [overflow-wrap:anywhere] min-w-0">
              {promotion.description}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-cream/10 min-w-0 max-w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs text-cream/60 min-w-0">
            <span className="flex items-center gap-1 min-w-0">
              <Sun className="w-3.5 h-3.5 shrink-0 text-sun" aria-hidden="true" />
              <span className="break-words [overflow-wrap:anywhere]">{formatTimeRange(promotion.startTime, promotion.endTime)}</span>
            </span>
            <span className="w-1 h-1 rounded-full bg-cream/20 shrink-0" aria-hidden="true" />
            <span className="flex items-center gap-1 min-w-0">
              <Moon className="w-3.5 h-3.5 shrink-0 text-cyan" aria-hidden="true" />
              <span className="break-words [overflow-wrap:anywhere]">
                {formatValidDays(promotion.validDays).replace(/,\s*/g, " • ")}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {promotion.validDays.map((day) => (
              <span
                key={day}
                className={`
                  px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider
                  ${colors.text} ${colors.bg} border ${colors.border}
                `}
              >
                {dayLabels[day]}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 text-sm font-bold text-cream/70 group-hover:gap-3 transition-gap">
            <span>Ver productos</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </div>
        </div>
      </div>
    </article>
  );
}