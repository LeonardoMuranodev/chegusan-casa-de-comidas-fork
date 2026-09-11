import { Link } from "react-router-dom";
import { twMerge } from "tailwind-merge";

import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "brand" | "ghost";
type Size = "sm" | "md" | "lg" | "icon" | "iconSm";

const variantStyles: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-black border border-ink",
  secondary: "bg-white text-ink border-1.5 border-ink hover:bg-zinc-50",
  brand:
    "bg-brand text-white hover:bg-brand-hover border border-brand shadow-sm",
  ghost: "bg-zinc-900 text-white hover:bg-black border border-transparent",
};

const sizeStyles: Record<Size, string> = {
  sm: "px-4 py-2 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 h-[52px] text-sm",
  icon: "w-10 h-10 p-0",
  iconSm: "w-8 h-8 p-0",
};

type BaseProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
};

type LinkProps = BaseProps & { to: string; onClick?: never } & Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    "children"
  >;
type ButtonProps = BaseProps & {
  to?: never;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
  disabled?: boolean;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export default function ActionButton(props: LinkProps | ButtonProps) {
  const {
    variant = "secondary",
    size = "md",
    className = "",
    children,
  } = props as BaseProps & {
    to?: string;
    onClick?: unknown;
    disabled?: boolean;
  };
  const base =
    "rounded-full font-bold text-center transition inline-flex items-center justify-center gap-2 cursor-pointer";
  const styles = twMerge(
    base,
    variantStyles[variant],
    sizeStyles[size],
    className,
  );

  if ("to" in props && props.to) {
    const { to } = props as LinkProps;
    return (
      <Link to={to} className={styles}>
        {children}
      </Link>
    );
  }

  const { disabled, onClick } = props as ButtonProps;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${styles} disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {children}
    </button>
  );
}
