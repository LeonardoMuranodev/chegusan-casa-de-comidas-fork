import React, { forwardRef } from 'react';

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
          hasError ? 'border-brand' : 'border-white/20'
        } rounded-2xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:border-brand transition-colors text-[15px] min-h-[90px] resize-none ${className || ''}`}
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
          {textarea}
          {typeof error === 'string' && error && (
            <span className="text-xs text-brand font-bold ml-2">{error}</span>
          )}
        </label>
      );
    }

    return (
      <div className="grid gap-1.5">
        {textarea}
        {typeof error === 'string' && error && (
          <span className="text-xs text-brand font-bold ml-2">{error}</span>
        )}
      </div>
    );
  }
);

InputTextarea.displayName = 'InputTextarea';

export { InputTextarea };
