import React, { forwardRef } from 'react';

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
          hasError ? 'border-brand' : 'border-white/20'
        } rounded-full px-4 py-3 text-white focus:outline-none focus:border-brand transition-colors text-[15px] ${
          type === 'date' ? '[color-scheme:dark]' : ''
        } ${className || ''}`}
        ref={ref}
        aria-invalid={hasError || undefined}
        {...props}
      />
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

    return input;
  }
);

Input.displayName = 'Input';

export { Input };
