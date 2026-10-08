import { twMerge } from "tailwind-merge";
import Button from "./Button";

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

function pageWindow(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, 2, page - 1, page, page + 1, totalPages - 1, totalPages]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  for (const page of sorted) {
    if (page - prev > 1) out.push("…");
    out.push(page);
    prev = page;
  }
  return out;
}

const disabledPill =
  "rounded-full font-bold text-center inline-flex items-center justify-center gap-2 border shadow-sm px-5 py-2.5 text-sm bg-white text-ink border-1.5 border-white opacity-50 pointer-events-none";

export default function Pagination({
  page,
  totalPages,
  total,
  shown,
  entityLabel,
  hrefForPage,
}: PaginationProps) {
  if (total === 0) return null;

  const link = (
    p: number,
    label: React.ReactNode,
    opts?: { current?: boolean; ariaLabel?: string; minWidth?: boolean },
  ) => {
    const isCurrent = opts?.current ?? false;
    const disabled =
      (!isCurrent && p === page) ||
      (label === "Anterior" && page <= 1) ||
      (label === "Siguiente" && page >= totalPages);
    if (disabled && !isCurrent) {
      return (
        <span
          aria-disabled="true"
          className={twMerge(disabledPill)}
        >
          {label}
        </span>
      );
    }
    if (isCurrent) {
      return (
        <span
          aria-current="page"
          aria-label={opts?.ariaLabel ?? "Página actual"}
          className="rounded-full font-bold text-center inline-flex items-center justify-center text-sm bg-cream text-ink border-1.5 border-cream min-w-[32px] min-h-[42px] px-2 py-2"
        >
          {label}
        </span>
      );
    }
    return (
      <Button
        to={hrefForPage(p)}
        onClick={scrollToTop}
        variant="secondary"
        size="sm"
        aria-label={opts?.ariaLabel ?? (typeof label === "string" ? `Página ${label}` : undefined)}
      >
        {label}
      </Button>
    );
  };

  return (
    <nav aria-label="Paginación" className="mt-6 flex flex-col items-center gap-3">
      <p className="text-xs text-white/70 tabular-nums" aria-live="polite">
        Mostrando {shown} de {total} {entityLabel}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {link(Math.max(1, page - 1), "Anterior", { ariaLabel: "Página anterior" })}
        {pageWindow(page, totalPages).map((p, i) =>
          p === "…" ? (
            <span
              key={`gap-${i}`}
              aria-hidden="true"
              className="text-xs text-white/40 px-1"
            >
              …
            </span>
          ) : (
            <span key={p}>
              {link(p, <span className="tabular-nums">{p}</span>, {
                current: p === page,
                minWidth: true,
              })}
            </span>
          ),
        )}
        {link(Math.min(totalPages, page + 1), "Siguiente", {
          ariaLabel: "Página siguiente",
        })}
      </div>
      <span className="text-xs text-white/70 py-2 tabular-nums">
        Página {page} de {totalPages}
      </span>
    </nav>
  );
}
