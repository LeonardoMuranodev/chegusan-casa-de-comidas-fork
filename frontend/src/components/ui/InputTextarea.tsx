import React, { forwardRef, useId } from "react";
import FieldError from "./FieldError";

export interface InputTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | boolean;
}

const InputTextarea = forwardRef<HTMLTextAreaElement, InputTextareaProps>(
  ({ className, error, label, required, ...props }, ref) => {
    const hasError = !!error;
    const errorMessage = typeof error === "string" ? error : undefined;
    const errorId = useId();
    const textarea = (
      <textarea
        ref={ref}
        required={required}
        aria-invalid={hasError || undefined}
        aria-describedby={errorMessage ? errorId : undefined}
        className={`autofill-dark w-full bg-black border-1.5 ${
          hasError ? "border-brand" : "border-white/20"
        } rounded-2xl px-5 py-2.5 text-white placeholder:text-white/60 focus:border-brand transition-colors text-sm min-h-22.5 resize-y ${className || ""}`}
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
          {textarea}
          <FieldError message={errorMessage} id={errorId} />
        </label>
      );
    }

    return (
      <div className="grid gap-1.5">
        {textarea}
        <FieldError message={errorMessage} id={errorId} />
      </div>
    );
  },
);

InputTextarea.displayName = "InputTextarea";

export { InputTextarea };



