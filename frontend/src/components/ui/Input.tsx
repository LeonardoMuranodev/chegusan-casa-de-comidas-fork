import React, { forwardRef } from "react";
import FieldError from "./FieldError";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, type, label, required, ...props }, ref) => {
    const hasError = !!error;
    const input = (
      <input
        type={type}
        className={`autofill-dark w-full bg-black border-1.5 ${
          hasError ? "border-brand" : "border-white/20"
        } rounded-full px-5 py-2.5 text-white focus:outline-none focus:border-brand transition-colors text-sm ${
          type === "date" ? "scheme-dark" : ""
        } ${className || ""}`}
        ref={ref}
        aria-invalid={hasError || undefined}
        {...props}
      />
    );

    if (label) {
      const showStar = required || label.trim().endsWith("*");
      const cleanLabel = label.trim().replace(/\s*\*$/, "");
      return (
        <label className="grid gap-1.5">
          <span className="text-xs font-bold tracking-widest opacity-60">
            {cleanLabel}
            {showStar ? " *" : ""}
          </span>
          {input}
          <FieldError message={typeof error === "string" ? error : undefined} />
        </label>
      );
    }

    return input;
  },
);

Input.displayName = "Input";

export { Input };
