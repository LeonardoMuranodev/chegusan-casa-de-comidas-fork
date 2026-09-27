import { Children, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode, TouchEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CarouselProps = {
  label: string;
  children: ReactNode;
  defaultIndex?: number;
  loop?: boolean;
  showArrows?: boolean;
  showDots?: boolean;
  hint?: boolean;
  className?: string;
  slideClassName?: string;
  prevLabel?: string;
  nextLabel?: string;
  getDotLabel?: (index: number) => string;
  autoplayMs?: number;
  onIndexChange?: (index: number) => void;
};

const SWIPE_THRESHOLD_PX = 50;
const HINT_NUDGE_PX = 28;

export default function Carousel({
  label,
  children,
  defaultIndex = 0,
  loop = true,
  showArrows = true,
  showDots = true,
  hint = true,
  className = "",
  slideClassName = "",
  prevLabel = "Anterior",
  nextLabel = "Siguiente",
  getDotLabel = (i) => `Ir a la diapositiva ${i + 1}`,
  autoplayMs,
  onIndexChange,
}: CarouselProps) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const [index, setIndex] = useState(() =>
    count === 0 ? 0 : Math.min(Math.max(defaultIndex, 0), count - 1),
  );
  const [nudge, setNudge] = useState(false);
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!hint || count <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t1 = window.setTimeout(() => setNudge(true), 400);
    const t2 = window.setTimeout(() => setNudge(false), 1100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [hint, count]);

  const goTo = useCallback(
    (next: number) => {
      if (count === 0) return;
      let target = next;
      if (loop) {
        target = ((next % count) + count) % count;
      } else {
        target = Math.min(Math.max(next, 0), count - 1);
      }
      setIndex(target);
      onIndexChange?.(target);
    },
    [count, loop, onIndexChange],
  );

  useEffect(() => {
    if (!autoplayMs || count <= 1 || autoplayPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => goTo(index + 1), autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplayMs, count, autoplayPaused, index, goTo]);

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setAutoplayPaused(true);
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = touchStartX.current - e.changedTouches[0].clientX;
    touchStartX.current = null;
    setAutoplayPaused(false);
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    goTo(index + (delta > 0 ? 1 : -1));
  };

  if (count === 0) return null;

  const showControls = count > 1;
  const prevDisabled = !loop && index === 0;
  const nextDisabled = !loop && index === count - 1;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={className}
      onMouseEnter={() => setAutoplayPaused(true)}
      onMouseLeave={() => setAutoplayPaused(false)}
      onFocusCapture={() => setAutoplayPaused(true)}
      onBlurCapture={() => setAutoplayPaused(false)}
    >
      <div
        className="relative overflow-hidden rounded-20"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-in-out motion-reduce:transition-none"
          style={{
            transform: `translateX(calc(-${index * 100}% - ${nudge ? HINT_NUDGE_PX : 0}px))`,
          }}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              className={`w-full shrink-0 ${slideClassName}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${count}`}
              aria-hidden={i !== index}
            >
              {slide}
            </div>
          ))}
        </div>

        {showControls && showArrows && (
          <>
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={prevDisabled}
              aria-label={prevLabel}
              className="absolute left-2 top-1/2 z-10 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/30 text-white shadow-md backdrop-blur-md transition hover:bg-black/50 hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={nextDisabled}
              aria-label={nextLabel}
              className="absolute right-2 top-1/2 z-10 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/30 text-white shadow-md backdrop-blur-md transition hover:bg-black/50 hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </>
        )}

        {showControls && showDots && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center">
            <div
              className="pointer-events-auto flex items-center gap-0 rounded-full border border-white/20 bg-black/40 px-1.5 py-1 shadow-lg backdrop-blur-md"
              role="tablist"
              aria-label={label}
            >
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={getDotLabel(i)}
                  aria-current={i === index}
                  className="flex h-5 w-5 touch-manipulation items-center justify-center cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === index
                        ? "w-5 bg-cream shadow"
                        : "w-1.5 bg-white/50 hover:bg-white/80"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
        {showControls && !showDots && (
          <span
            aria-live="polite"
            className="absolute bottom-3 right-3 z-10 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-xs font-bold text-white shadow-lg backdrop-blur-md"
          >
            {index + 1} / {count}
          </span>
        )}
      </div>
    </div>
  );
}
