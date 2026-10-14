import { useRef, type KeyboardEvent } from "react";

export interface TabOption {
  id: string;
  label: string;
}

export interface TabsProps {
  id: string;
  value: string;
  onChange: (id: string) => void;
  options: TabOption[];
  label: string;
  size?: "sm" | "md";
  className?: string;
}

function baseButtonClasses(size: "sm" | "md") {
  return size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm";
}

export default function Tabs({
  id,
  value,
  onChange,
  options,
  label,
  size = "md",
  className = "",
}: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  const selectAndFocus = (nextIndex: number) => {
    const option = options[nextIndex];
    if (!option) return;
    onChange(option.id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    buttons?.[nextIndex]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = Math.max(
      0,
      options.findIndex((option) => option.id === value),
    );
    let next = -1;
    if (event.key === "ArrowRight") {
      next = (currentIndex + 1) % options.length;
    } else if (event.key === "ArrowLeft") {
      next = (currentIndex - 1 + options.length) % options.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = options.length - 1;
    }
    if (next === -1) return;
    event.preventDefault();
    selectAndFocus(next);
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={[
        "flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm border-1.5 border-cream/15 p-1 w-fit max-w-full overflow-x-auto tablist-scroll",
        className,
      ].join(" ")}
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            id={`${id}-tab-${option.id}`}
            aria-selected={selected}
            aria-controls={`${id}-panel-${option.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.id)}
            className={[
              "rounded-full font-bold tracking-wide transition-colors whitespace-nowrap shrink-0",
              baseButtonClasses(size),
              selected
                ? "bg-brand text-white shadow"
                : "text-cream/70 hover:text-cream hover:bg-white/5",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}