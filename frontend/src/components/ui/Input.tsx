import React, { forwardRef } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={`autofill-dark w-full bg-black border-1.5 ${
          error ? 'border-brand' : 'border-white/20'
        } rounded-full px-4 py-3 text-white focus:outline-none focus:border-brand transition-colors text-[15px] ${
          type === 'date' ? '[color-scheme:dark]' : ''
        } ${className || ''}`}
        ref={ref}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';

export { Input };
