import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  shown: number;
  entityLabel: string;
  /** Construye el href para una página (preservando el resto de params). */
  hrefForPage: (page: number) => string;
}

function scrollToTop() {
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

const arrowClass =
  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-cream transition-colors hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/70 focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const disabledArrowClass = `${arrowClass} pointer-events-none opacity-35`;

export default function Pagination({
  page,
  totalPages,
  total,
  shown,
  entityLabel,
  hrefForPage,
}: PaginationProps) {
  if (total === 0) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const pageSize =
    shown > 0 ? shown : Math.max(1, Math.ceil(total / safeTotalPages));
  const rangeEnd =
    safePage >= safeTotalPages ? total : Math.min(total, safePage * pageSize);
  const rangeStart = Math.max(1, rangeEnd - pageSize + 1);
  const hasPrev = safePage > 1;
  const hasNext = safePage < safeTotalPages;

  const arrow = (direction: "prev" | "next") => {
    const isPrev = direction === "prev";
    const label = isPrev ? "Página anterior" : "Página siguiente";
    const disabled = isPrev ? !hasPrev : !hasNext;
    const icon = isPrev ? (
      <ChevronLeft
        className="h-4 w-4"
        strokeWidth={2.2}
        aria-hidden="true"
      />
    ) : (
      <ChevronRight
        className="h-4 w-4"
        strokeWidth={2.2}
        aria-hidden="true"
      />
    );

    if (disabled) {
      return (
        <span
          aria-disabled="true"
          aria-label={label}
          className={disabledArrowClass}
        >
          {icon}
        </span>
      );
    }

    return (
      <Link
        to={hrefForPage(isPrev ? safePage - 1 : safePage + 1)}
        onClick={scrollToTop}
        aria-label={label}
        className={arrowClass}
      >
        {icon}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Paginación"
      className="mt-6 flex flex-col items-center gap-4"
    >
      <p className="text-center text-xs text-cream/50" aria-live="polite">
        Mostrando{" "}
        <span className="font-semibold tabular-nums text-cream/80">
          {rangeStart}–{rangeEnd}
        </span>{" "}
        de {total} {entityLabel}
      </p>

      <div className="flex items-center justify-center gap-3">
        {arrow("prev")}
        <span className="text-sm font-bold tabular-nums text-cream/70">
          Página {safePage} de {safeTotalPages}
        </span>
        {arrow("next")}
      </div>
    </nav>
  );
}
