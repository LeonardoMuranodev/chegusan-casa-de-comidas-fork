import React, { forwardRef, useId, useState } from "react";
import FieldError from "./FieldError";
import { Eye, EyeOff } from "lucide-react";

export interface InputPasswordProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  label?: string;
  error?: string | boolean;
}

const InputPassword = forwardRef<HTMLInputElement, InputPasswordProps>(
  (
    { className, error, label, required, placeholder = "••••••••", ...props },
    ref,
  ) => {
    const [show, setShow] = useState(false);
    const hasError = !!error;
    const errorMessage = typeof error === "string" ? error : undefined;
    const errorId = useId();
    const input = (
      <div className="relative">
        <input
          ref={ref}
          type={show ? "text" : "password"}
          placeholder={placeholder}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={errorMessage ? errorId : undefined}
          className={`autofill-dark w-full bg-black border-1.5 ${
            hasError ? "border-brand" : "border-white/20"
          } rounded-full px-5 py-2.5 pr-12 text-white focus:border-brand transition-colors text-sm ${className || ""}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={show}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-cream/60 hover:text-white cursor-pointer transition-colors"
        >
          {show ? <Eye className="w-5 h-5" aria-hidden="true" /> : <EyeOff className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>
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

    return (
      <div className="grid gap-1.5">
        {input}
        <FieldError message={errorMessage} id={errorId} />
      </div>
    );
  },
);

InputPassword.displayName = "InputPassword";

export { InputPassword };


