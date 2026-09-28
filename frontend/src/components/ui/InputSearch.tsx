import React, { forwardRef } from "react";
import { Search } from "lucide-react";

export interface InputSearchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  containerClassName?: string;
}

const InputSearch = forwardRef<HTMLInputElement, InputSearchProps>(
  ({ className, containerClassName, type = "search", ...props }, ref) => {
    return (
      <div className={`relative flex-1 ${containerClassName || ""}`}>
        <Search
          aria-hidden="true"
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none"
        />
        <input
          ref={ref}
          type={type}
          enterKeyHint="search"
          {...props}
          className={`autofill-dark w-full bg-black border-1.5 border-white/20 rounded-full px-5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/60 focus:border-brand transition-colors ${className || ""}`}
        />
      </div>
    );
  },
);

InputSearch.displayName = "InputSearch";

export { InputSearch };


