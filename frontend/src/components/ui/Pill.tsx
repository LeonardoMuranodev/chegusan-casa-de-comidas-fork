import { twMerge } from "tailwind-merge";

type PillProps = {
  children: React.ReactNode;
  variant?: "default" | "dark" | "brand" | "cyan" | "sun" | "emerald";
  size?: "sm" | "md";
  className?: string;
};

const variantStyles: Record<NonNullable<PillProps["variant"]>, string> = {
  default: "bg-white text-ink shadow-sm border border-ink/10",
  dark: "bg-ink text-white border border-ink",
  brand: "bg-brand text-white border border-brand",
  cyan: "bg-cyan text-ink border border-black/10",
  sun: "bg-sun text-ink border border-black/10",
  emerald: "bg-emerald-500 text-white border border-emerald-600",
};

const sizeStyles: Record<NonNullable<PillProps["size"]>, string> = {
  sm: "px-2.5 py-1 text-xs",
  md: "px-3 py-1 text-xs",
};

export default function Pill({
  children,
  variant = "default",
  size = "sm",
  className = "",
}: PillProps) {
  return (
    <span
      className={twMerge(
        "font-bold rounded-full",
        sizeStyles[size],
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
