import React, { forwardRef, useId } from "react";
import FieldError from "./FieldError";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, type, label, required, ...props }, ref) => {
    const hasError = !!error;
    const errorMessage = typeof error === "string" ? error : undefined;
    const errorId = useId();
    const input = (
      <input
        type={type}
        required={required}
        className={`autofill-dark w-full min-w-0 bg-black border-1.5 ${
          hasError ? "border-brand" : "border-white/20"
        } rounded-full px-5 py-2.5 text-white focus:border-brand transition-colors text-sm ${
          type === "date" ? "scheme-dark" : ""
        } ${className || ""}`}
        ref={ref}
        aria-invalid={hasError || undefined}
        aria-describedby={errorMessage ? errorId : undefined}
        {...props}
      />
    );

    if (label) {
      const showStar = required || label.trim().endsWith("*");
      const cleanLabel = label.trim().replace(/\s*\*$/, "");
      return (
        <label className="grid gap-1.5">
          <span className="text-xs font-bold tracking-widest text-white/70">
            {cleanLabel}
            {showStar ? " *" : ""}
          </span>
          {input}
          <FieldError message={errorMessage} id={errorId} />
        </label>
      );
    }

    return input;
  },
);

Input.displayName = "Input";

export { Input };


