import { Children, useCallback, useRef, useState } from 'react'
import type { ReactNode, TouchEvent } from 'react'

type CarouselProps = {
  label: string
  children: ReactNode
  defaultIndex?: number
  loop?: boolean
  showArrows?: boolean
  showDots?: boolean
  className?: string
  slideClassName?: string
  prevLabel?: string
  nextLabel?: string
  getDotLabel?: (index: number) => string
  onIndexChange?: (index: number) => void
}

const SWIPE_THRESHOLD_PX = 50

export default function Carousel({
  label,
  children,
  defaultIndex = 0,
  loop = true,
  showArrows = true,
  showDots = true,
  className = '',
  slideClassName = '',
  prevLabel = 'Anterior',
  nextLabel = 'Siguiente',
  getDotLabel = (i) => `Ir a la diapositiva ${i + 1}`,
  onIndexChange,
}: CarouselProps) {
  const slides = Children.toArray(children)
  const count = slides.length
  const [index, setIndex] = useState(() =>
    count === 0 ? 0 : Math.min(Math.max(defaultIndex, 0), count - 1),
  )
  const touchStartX = useRef<number | null>(null)

  const goTo = useCallback(
    (next: number) => {
      if (count === 0) return
      let target = next
      if (loop) {
        target = ((next % count) + count) % count
      } else {
        target = Math.min(Math.max(next, 0), count - 1)
      }
      setIndex(target)
      onIndexChange?.(target)
    },
    [count, loop, onIndexChange],
  )

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null) return
    const delta = touchStartX.current - e.changedTouches[0].clientX
    touchStartX.current = null
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return
    goTo(index + (delta > 0 ? 1 : -1))
  }

  if (count === 0) return null

  const showControls = count > 1
  const prevDisabled = !loop && index === 0
  const nextDisabled = !loop && index === count - 1

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={className}
    >
      <div
        className="overflow-hidden rounded-[20px]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-in-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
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
      </div>

      {showControls && (
        <div className="mt-4 flex items-center justify-between gap-3">
          {showArrows ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goTo(index - 1)}
                disabled={prevDisabled}
                aria-label={prevLabel}
                className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-ink bg-white text-ink transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                disabled={nextDisabled}
                aria-label={nextLabel}
                className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-ink bg-white text-ink transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          ) : (
            <span aria-live="polite" className="text-sm font-bold text-white/60">
              {index + 1} / {count}
            </span>
          )}

          {showDots ? (
            <div className="flex items-center gap-2" role="tablist" aria-label={label}>
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={getDotLabel(i)}
                  aria-current={i === index}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === index ? 'w-6 bg-cream' : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          ) : (
            <span aria-live="polite" className="text-sm font-bold text-white/60">
              {index + 1} / {count}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
