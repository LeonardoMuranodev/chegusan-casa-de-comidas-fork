import { Check, Store } from "lucide-react";
import type { Branch } from "../../types/branch";

interface ProductBranchSelectorProps {
  value: string[];
  onChange: (branchIds: string[]) => void;
  branches: Branch[];
  error?: string;
  disabled?: boolean;
}

export default function ProductBranchSelector({
  value,
  onChange,
  branches,
  error,
  disabled = false,
}: ProductBranchSelectorProps) {
  const toggle = (branchId: string) => {
    if (disabled) return;
    onChange(
      value.includes(branchId)
        ? value.filter((id) => id !== branchId)
        : [...value, branchId],
    );
  };

  return (
    <fieldset className="grid gap-2" disabled={disabled}>
      <legend className="text-xs font-bold tracking-widest text-white/70">
        Sucursales *
      </legend>
      <p className="text-xs text-white/50">
        El producto se ofrece sólo en las sucursales tildadas. Al destildar una
        sucursal se conserva su stock pero deja de venderse ahí.
      </p>

      {branches.length === 0 ? (
        <div className="bg-black/40 border-1.5 border-white/15 rounded-2xl p-5 text-center">
          <Store
            className="w-8 h-8 mx-auto mb-2 text-cream/30"
            aria-hidden="true"
          />
          <p className="text-sm text-white/60">
            Todavía no hay sucursales cargadas.
          </p>
        </div>
      ) : (
        <div className="bg-black border-1.5 border-white/20 rounded-2xl overflow-hidden">
          {branches.map((branch) => {
            const selected = value.includes(branch.id);
            return (
              <button
                key={branch.id}
                type="button"
                role="checkbox"
                aria-checked={selected}
                onClick={() => toggle(branch.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors border-b border-cream/5 last:border-b-0 cursor-pointer hover:bg-cream/5 ${
                  selected ? "bg-brand/10" : ""
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md border grid place-items-center shrink-0 transition-colors ${
                    selected
                      ? "bg-brand border-brand text-white"
                      : "border-cream/30"
                  }`}
                >
                  {selected && (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-cream truncate">
                    {branch.name}
                  </span>
                  <span className="block text-xs text-white/50">
                    {branch.city}
                  </span>
                </span>
                {!branch.isActive && (
                  <span className="text-xs font-bold text-amber-300">
                    Inactiva
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-bold text-brand">
          {error}
        </p>
      )}
    </fieldset>
  );
}
