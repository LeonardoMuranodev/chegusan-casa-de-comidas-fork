import type { ProductOption, ProductOptionType } from "../../types/product";
import { formatCurrency } from "../../utils/format";

interface ProductOptionsSelectorProps {
  options: ProductOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

const GROUP_ORDER: ProductOptionType[] = ["size", "flavor", "extra", "remove"];

const GROUP_META: Record<
  ProductOptionType,
  { title: string; hint: string; multiple: boolean }
> = {
  size: { title: "Tamaño", hint: "Obligatorio", multiple: false },
  flavor: { title: "Sabor", hint: "Obligatorio", multiple: false },
  extra: { title: "Ingredientes adicionales", hint: "Opcional", multiple: true },
  remove: { title: "Sin ingredientes", hint: "Opcional", multiple: true },
};

const sortByName = (a: ProductOption, b: ProductOption) =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

export default function ProductOptionsSelector({
  options,
  selectedIds,
  onChange,
}: ProductOptionsSelectorProps) {
  const available = options.filter((option) => option.isAvailable);
  const groups = GROUP_ORDER.map((type) => ({
    type,
    options: available.filter((option) => option.type === type).sort(sortByName),
  })).filter((group) => group.options.length > 0);

  const isSelected = (option: ProductOption) => selectedIds.includes(option.id);

  const handleSingle = (group: ProductOption[], option: ProductOption) => {
    const rest = selectedIds.filter(
      (id) => !group.some((groupOption) => groupOption.id === id),
    );
    onChange([...rest, option.id]);
  };

  const handleMultiple = (option: ProductOption) => {
    onChange(
      isSelected(option)
        ? selectedIds.filter((id) => id !== option.id)
        : [...selectedIds, option.id],
    );
  };

  if (groups.length === 0) return null;

  return (
    <div className="grid gap-4">
      {groups.map(({ type, options: groupOptions }) => {
        const meta = GROUP_META[type];
        return (
          <fieldset key={type}>
            <legend className="text-xs font-bold uppercase tracking-wider text-white/60 mb-2">
              {meta.title}
              <span className="ml-2 normal-case tracking-normal font-semibold text-brand">
                {meta.hint}
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {groupOptions.map((option) => {
                const selected = isSelected(option);
                const label =
                  type === "remove"
                    ? option.name.toLowerCase().startsWith("sin ")
                      ? option.name
                      : `Sin ${option.name}`
                    : option.name;
                return (
                  <label
                    key={option.id}
                    className={[
                      "flex items-center gap-2 rounded-full border-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-body font-semibold cursor-pointer transition-all select-none",
                      selected
                        ? "border-brand bg-brand/20 text-white shadow-sm"
                        : "border-white/15 bg-white/5 text-white/80 hover:border-white/35 hover:bg-white/10 hover:text-white",
                    ].join(" ")}
                  >
                    <input
                      type={meta.multiple ? "checkbox" : "radio"}
                      name={`product-option-${type}`}
                      className="sr-only"
                      checked={selected}
                      onChange={() =>
                        meta.multiple
                          ? handleMultiple(option)
                          : handleSingle(groupOptions, option)
                      }
                    />
                    <span>{label}</span>
                    {option.priceDelta > 0 && (
                      <span className="text-xs font-bold text-brand">
                        + {formatCurrency(option.priceDelta)}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
