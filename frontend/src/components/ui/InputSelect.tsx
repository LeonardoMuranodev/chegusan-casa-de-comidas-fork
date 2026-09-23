import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface InputSelectOption {
  value: string;
  label: string;
  dotClass?: string;
  node?: React.ReactNode;
}

export interface InputSelectProps {
  label?: string;
  value: string;
  options: InputSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  size?: 'sm' | 'md';
  error?: string | boolean;
  required?: boolean;
}

export function InputSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  size = 'md',
  error,
  required,
}: InputSelectProps) {
  const [open, setOpen] = useState(false);
  const hasError = !!error;
  const selected = options.find((o) => o.value === value) || null;

  const buttonClass =
    size === 'md'
      ? `w-full h-11 bg-black border-1.5 rounded-full px-4 flex items-center justify-between gap-3 text-[15px] text-white outline-none focus:border-brand cursor-pointer transition-colors ${hasError ? 'border-brand' : 'border-white/20'}`
      : `w-full h-10 bg-black border-1.5 rounded-full px-4 flex items-center justify-between gap-3 text-sm text-white outline-none focus:border-brand cursor-pointer transition-colors ${hasError ? 'border-brand' : 'border-white/20'}`;

  const trigger = (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={buttonClass}
      >
        <span className="flex items-center gap-2 font-bold whitespace-nowrap truncate min-w-0 flex-1">
          {selected ? (
            <>
              {selected.dotClass && <span className={`w-2 h-2 rounded-full flex-shrink-0 ${selected.dotClass}`} />}
              {selected.node ? selected.node : <span className="truncate">{selected.label}</span>}
            </>
          ) : (
            <span className="text-white/40 truncate">{placeholder || 'Seleccionar'}</span>
          )}
        </span>
        <ChevronDown className={`flex-shrink-0 w-4 h-4 text-white/40 transition-transform ml-2 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="listbox"
            className={`absolute z-50 mt-2 w-full min-w-[160px] bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl max-h-60 overflow-y-auto ${size === 'sm' ? 'right-0' : 'left-0'}`}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value || '__all'}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                    isSelected ? 'bg-brand/15 text-brand' : 'text-cream/70 hover:bg-cream/5 hover:text-cream'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.dotClass && <span className={`w-2 h-2 rounded-full flex-shrink-0 ${opt.dotClass}`} />}
                    {opt.node ? opt.node : opt.label}
                  </span>
                  {isSelected && <Check className="w-4 h-4 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );

  if (label) {
    const showStar = required || label.trim().endsWith('*');
    const cleanLabel = label.trim().replace(/\s*\*$/, '');
    return (
      <div className="grid gap-1.5">
        <span className="text-xs font-bold tracking-widest opacity-60">
          {cleanLabel}
          {showStar ? ' *' : ''}
        </span>
        {trigger}
        {typeof error === 'string' && error && (
          <span className="text-xs text-brand font-bold">{error}</span>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      {trigger}
      {typeof error === 'string' && error && (
        <span className="text-xs text-brand font-bold">{error}</span>
      )}
    </div>
  );
}
