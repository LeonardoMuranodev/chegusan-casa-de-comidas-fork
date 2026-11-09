import { Link } from "react-router-dom";
import { twMerge } from "tailwind-merge";

import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "link";
type Size = "sm" | "md" | "lg" | "icon" | "iconSm";

const variantStyles: Record<Variant, string> = {
  primary:
    "bg-brand text-white hover:bg-brand-hover border border-brand hover:border-brand-hover shadow-sm",
  secondary:
    "bg-white text-ink border-1.5 border-white hover:bg-zinc-200 hover:border-white",
  danger:
    "bg-red-600 text-white border border-red-600 hover:bg-red-500 hover:border-red-500 shadow-sm",
  link: "bg-transparent text-cream underline decoration-1 underline-offset-2 hover:text-brand border-0 shadow-none p-0 font-bold text-xs rounded-none justify-start text-left",
};

const sizeStyles: Record<Size, string> = {
  sm: "px-4 py-2 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 h-[52px] text-sm",
  icon: "w-11 h-11 p-0 shrink-0 aspect-square",
  iconSm: "w-11 h-11 p-0 shrink-0 aspect-square",
};

type BaseProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
};

type LinkProps = BaseProps & {
  to: string;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
} & Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    "children"
  >;
type ButtonProps = BaseProps & {
  to?: never;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
  disabled?: boolean;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export default function Button(props: LinkProps | ButtonProps) {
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
    "rounded-full font-bold text-center transition-colors inline-flex items-center justify-center gap-2 cursor-pointer";
  // compat alias

  const styles = twMerge(
    base,
    variantStyles[variant],
    variant === "link" ? "" : sizeStyles[size],
    className,
  );

  if ("to" in props && props.to) {
    const {
      to,
      variant: _v,
      size: _s,
      className: _c,
      children: _ch,
      ...rest
    } = props as LinkProps & BaseProps;
    return (
      <Link to={to} className={styles} {...rest}>
        {children}
      </Link>
    );
  }

  const {
    disabled,
    onClick,
    type = "button",
    variant: _bv,
    size: _bs,
    className: _bc,
    children: _bch,
    ...rest
  } = props as ButtonProps & BaseProps;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${styles} disabled:opacity-50 disabled:cursor-not-allowed`}
      {...rest}
    >
      {children}
    </button>
  );
}

export { Button as ActionButton };
