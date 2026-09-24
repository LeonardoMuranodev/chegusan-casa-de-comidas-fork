import React, { forwardRef } from "react";
import FieldError from "./FieldError";

export interface InputTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | boolean;
}

const InputTextarea = forwardRef<HTMLTextAreaElement, InputTextareaProps>(
  ({ className, error, label, required, ...props }, ref) => {
    const hasError = !!error;
    const textarea = (
      <textarea
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`autofill-dark w-full bg-black border-1.5 ${
          hasError ? "border-brand" : "border-white/20"
        } rounded-2xl px-5 py-2.5 text-white placeholder:text-white/40 focus:outline-none focus:border-brand transition-colors text-sm min-h-[90px] resize-none ${className || ""}`}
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
          {textarea}
          <FieldError message={typeof error === "string" ? error : undefined} />
        </label>
      );
    }

    return (
      <div className="grid gap-1.5">
        {textarea}
        <FieldError message={typeof error === "string" ? error : undefined} />
      </div>
    );
  },
);

InputTextarea.displayName = "InputTextarea";

export { InputTextarea };
