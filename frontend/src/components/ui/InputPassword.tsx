import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface InputPasswordProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string | boolean;
}

const InputPassword = forwardRef<HTMLInputElement, InputPasswordProps>(
  ({ className, error, label, required, placeholder = '••••••••', ...props }, ref) => {
    const [show, setShow] = useState(false);
    const hasError = !!error;
    const input = (
      <div className="relative">
        <input
          ref={ref}
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          aria-invalid={hasError || undefined}
          className={`autofill-dark w-full bg-black border-1.5 ${
            hasError ? 'border-brand' : 'border-white/20'
          } rounded-full px-4 py-3 pr-12 text-white focus:outline-none focus:border-brand transition-colors text-[15px] ${className || ''}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-cream/60 hover:text-white cursor-pointer transition-colors"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    );

    if (label) {
      const showStar = required || label.trim().endsWith('*');
      const cleanLabel = label.trim().replace(/\s*\*$/, '');
      return (
        <label className="grid gap-1.5">
          <span className="text-xs font-bold tracking-widest opacity-60">
            {cleanLabel}
            {showStar ? ' *' : ''}
          </span>
          {input}
          {typeof error === 'string' && error && (
            <span className="text-xs text-brand font-bold ml-2">{error}</span>
          )}
        </label>
      );
    }

    return (
      <div className="grid gap-1.5">
        {input}
        {typeof error === 'string' && error && (
          <span className="text-xs text-brand font-bold ml-2">{error}</span>
        )}
      </div>
    );
  }
);

InputPassword.displayName = 'InputPassword';

export { InputPassword };
