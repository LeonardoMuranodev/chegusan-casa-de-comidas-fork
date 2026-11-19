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
  getDotLabel = (index) => `Ir a la diapositiva ${index + 1}`,
  autoplayMs,
  onIndexChange,
}: CarouselProps) {
  const originalSlides = Children.toArray(children);
  const count = originalSlides.length;

  // trackIndex: 0 = clone último, 1..count = reales, count+1 = clone primero
  const [trackIndex, setTrackIndex] = useState(() => {
    if (count === 0) return 0;
    const clamped = Math.min(Math.max(defaultIndex, 0), count - 1);
    return loop ? clamped + 1 : clamped;
  });
  const [nudge, setNudge] = useState(false);
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  // isJumping = true solo durante salto instantáneo clon↔real
  const [isJumping, setIsJumping] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const rafRef = useRef<number>();

  // Índice lógico expuesto (0..count-1)
  const logicalIndex = loop
    ? (trackIndex === 0 ? count - 1 : trackIndex === count + 1 ? 0 : trackIndex - 1)
    : trackIndex;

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

  const logicalIndexFromTrack = useCallback((t: number) => {
    if (!loop) return Math.min(Math.max(t, 0), count - 1);
    if (t <= 0) return count - 1;
    if (t >= count + 1) return 0;
    return t - 1;
  }, [loop, count]);

  // Navegación interna por trackIndex (permite ir a clones 0 y count+1)
  const goToTrack = useCallback(
    (nextTrackIndex: number, instant = false) => {
      if (count === 0) return;

      let targetTrack = nextTrackIndex;
      if (!loop) {
        targetTrack = Math.min(Math.max(nextTrackIndex, 0), count - 1);
      }
      // Con loop: permitimos 0 y count+1 (los clones)

      if (instant) {
        setIsJumping(true);
        setTrackIndex(targetTrack);
        onIndexChange?.(logicalIndexFromTrack(targetTrack));
        requestAnimationFrame(() => setIsJumping(false));
      } else {
        // Animación normal: isJumping = false → duration 500ms
        setTrackIndex(targetTrack);
        onIndexChange?.(logicalIndexFromTrack(targetTrack));
      }
    },
    [count, loop, onIndexChange, logicalIndexFromTrack],
  );

  // Siguiente: avanza trackIndex +1; si pasa de count → count+1 (clone primero)
  const goNext = useCallback(() => {
    if (count === 0) return;
    setTrackIndex((curr) => {
      if (!loop) return Math.min(curr + 1, count - 1);
      const next = curr + 1;
      if (next === count + 2) return 1; // seguridad
      goToTrack(next, false);
      return next; // functional update no usado porque goToTrack ya setea
    });
    // Nota: usamos goToTrack directo para evitar closure stale
  }, [count, loop, goToTrack]);

  // Anterior: retrocede trackIndex -1; si pasa de 1 → 0 (clone último)
  const goPrev = useCallback(() => {
    if (count === 0) return;
    setTrackIndex((curr) => {
      if (!loop) return Math.max(curr - 1, 0);
      const prev = curr - 1;
      if (prev === -1) return count; // seguridad
      goToTrack(prev, false);
      return prev;
    });
  }, [count, loop, goToTrack]);

  // Ir a índice lógico (dots, click específico) - normaliza a real
  const goTo = useCallback(
    (nextLogical: number, instant = false) => {
      if (count === 0) return;
      let targetLogical = nextLogical;
      if (!loop) {
        targetLogical = Math.min(Math.max(nextLogical, 0), count - 1);
      } else {
        targetLogical = ((nextLogical % count) + count) % count;
      }
      const targetTrack = loop ? targetLogical + 1 : targetLogical;
      goToTrack(targetTrack, instant);
    },
    [count, loop, goToTrack],
  );

  // Autoplay usa goNext
  useEffect(() => {
    if (!autoplayMs || count <= 1 || autoplayPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => goNext(), autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplayMs, count, autoplayPaused, goNext]);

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
    if (delta > 0) goNext(); else goPrev();
  };

  // Limpieza del requestAnimationFrame pendiente al desmontar.
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (count === 0) return null;

  const showControls = count > 1;

  const slides = loop
    ? [
        originalSlides[count - 1], // clone último en 0
        ...originalSlides,         // reales en 1..count
        originalSlides[0],         // clone primero en count+1
      ]
    : originalSlides;

  const totalSlides = slides.length;
  const translateX = -trackIndex * 100;

  const handleTransitionEnd = () => {
    if (!loop || isJumping) return;
    // En clone del último (0) → salto instantáneo al último real (count)
    if (trackIndex === 0) {
      rafRef.current = requestAnimationFrame(() => {
        setIsJumping(true);
        setTrackIndex(count);
        onIndexChange?.(count - 1);
        rafRef.current = requestAnimationFrame(() => setIsJumping(false));
      });
    }
    // En clone del primero (count+1) → salto instantáneo al primero real (1)
    else if (trackIndex === count + 1) {
      rafRef.current = requestAnimationFrame(() => {
        setIsJumping(true);
        setTrackIndex(1);
        onIndexChange?.(0);
        rafRef.current = requestAnimationFrame(() => setIsJumping(false));
      });
    }
  };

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
            transform: `translateX(calc(${translateX}% - ${nudge && !isJumping ? HINT_NUDGE_PX : 0}px))`,
            transitionDuration: isJumping ? "0ms" : "500ms",
          }}
          onTransitionEnd={handleTransitionEnd}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              className={`w-full max-w-full min-w-0 shrink-0 overflow-hidden ${slideClassName}`}
              role="group"
              aria-roledescription="slide"
              aria-label={loop
                ? `${i === 0 ? count : i === totalSlides - 1 ? 1 : i} de ${count}`
                : `${i + 1} de ${count}`}
              aria-hidden={loop ? i !== trackIndex : i !== trackIndex}
            >
              {slide}
            </div>
          ))}
        </div>

        {showControls && showArrows && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={prevLabel}
              className="absolute left-2 top-1/2 z-10 -translate-y-1/2 p-1.5 text-white/70 hover:text-cream transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={nextLabel}
              className="absolute right-2 top-1/2 z-10 -translate-y-1/2 p-1.5 text-white/70 hover:text-cream transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {showControls && showDots && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
            <div
              className="pointer-events-auto flex items-center gap-1.5 px-2 py-1"
              role="tablist"
              aria-label={label}
            >
              {originalSlides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={getDotLabel(index)}
                  aria-current={index === logicalIndex}
                  className="flex h-5 w-5 touch-manipulation items-center justify-center cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      index === logicalIndex
                        ? "w-6 bg-cream shadow"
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
            className="absolute bottom-3 right-3 z-10 px-3 py-1 text-xs font-bold text-white/80 shadow-md"
          >
            {logicalIndex + 1} / {count}
          </span>
        )}
      </div>
    </div>
  );
}