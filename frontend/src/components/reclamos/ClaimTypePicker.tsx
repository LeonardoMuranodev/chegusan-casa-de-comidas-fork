import FieldError from "../ui/FieldError";
import { CLAIM_OPTIONS } from "./claimOptions";

interface ClaimTypePickerProps {
  value: string;
  onChange: (id: string) => void;
  error: string | undefined;
}

export default function ClaimTypePicker({
  value,
  onChange,
  error,
}: ClaimTypePickerProps) {
  return (
    <fieldset className="grid gap-2.5">
      <legend className="text-xs font-bold tracking-widest text-white/70 mb-2">
        1. Seleccioná el motivo de tu contacto *
      </legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {CLAIM_OPTIONS.map(({ id, label, description, icon: Icon }) => {
          const isSelected = value === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(id)}
              className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan focus-visible:outline-none ${
                isSelected
                  ? "bg-brand/15 border-brand text-cream shadow-md shadow-brand/10"
                  : "bg-white/5 border-cream/10 text-cream/70 hover:bg-white/10 hover:border-cream/20"
              }`}
            >
              <div
                aria-hidden="true"
                className={`p-2 rounded-xl shrink-0 ${
                  isSelected
                    ? "bg-brand text-ink"
                    : "bg-white/10 text-cream/70"
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <span className="block text-xs font-bold leading-snug">
                  {label}
                </span>
                <span className="block text-[11px] opacity-60 mt-0.5 leading-tight">
                  {description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <FieldError message={error} />
    </fieldset>
  );
}
