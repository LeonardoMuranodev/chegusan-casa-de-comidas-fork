import { twMerge } from "tailwind-merge";

type BadgeProps = {
  children: React.ReactNode;
  variant?:
    | "primary"
    | "secondary"
    | "gray"
    | "blue"
    | "sun"
    | "violet"
    | "indigo"
    | "emerald"
    | "rose";
  className?: string;
  /** Permite pintar colores arbitrarios (p. ej. el color de un estado configurable). */
  style?: React.CSSProperties;
};

const variantStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  primary: "bg-brand text-white border border-brand",
  secondary: "bg-white text-ink border border-white",
  gray: "bg-gray-500 text-white border border-gray-500",
  blue: "bg-blue-500 text-white border border-blue-500",
  sun: "bg-sun text-ink border border-black/10",
  violet: "bg-violet-500 text-white border border-violet-500",
  indigo: "bg-indigo-500 text-white border border-indigo-500",
  emerald: "bg-emerald-500 text-ink border border-emerald-500",
  rose: "bg-rose-500 text-ink border border-rose-500",
};

export default function Badge({
  children,
  variant = "primary",
  className = "",
  style,
}: BadgeProps) {
  return (
      <span
        style={style}
        className={twMerge(
          "font-bold rounded-full px-3 py-1 text-xs tabular-nums w-fit shrink-0 whitespace-nowrap",
          variantStyles[variant],
          className,
        )}
      >
      {children}
    </span>
  );
}
