import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import Button from "../ui/Button";
import { Input } from "../ui/Input";
import { InputSelect } from "../ui/InputSelect";
import InputToggle from "../ui/InputToggle";
import SectionHeader from "../ui/SectionHeader";
import { getErrorMessage } from "../../services/api";
import { useUpdateProductOptions } from "../../services/adminProducts";
import { useIngredients } from "../../services/ingredients";
import type { ProductOption, ProductOptionType } from "../../types/product";

interface ProductOptionsEditorProps {
  productId: string;
  options: ProductOption[];
}

interface OptionRow {
  key: number;
  type: ProductOptionType;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
  sortOrder: number;
  ingredientId: string | null;
  quantityDelta: number;
}

const TYPE_OPTIONS: { value: ProductOptionType; label: string }[] = [
  { value: "size", label: "Tamaño" },
  { value: "flavor", label: "Sabor" },
  { value: "extra", label: "Ingrediente adicional" },
  { value: "remove", label: "Quitar ingrediente" },
];

const TYPE_LABEL: Record<ProductOptionType, string> = {
  size: "Tamaño",
  flavor: "Sabor",
  extra: "Adicional",
  remove: "Quitar",
};

const affectsConsumption = (type: ProductOptionType) =>
  type === "extra" || type === "remove";

let nextKey = 0;

const toRows = (options: ProductOption[]): OptionRow[] =>
  [...options]
    .sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
    )
    .map((option) => ({
      key: nextKey++,
      type: option.type,
      name: option.name,
      priceDelta: Number(option.priceDelta),
      isAvailable: option.isAvailable,
      sortOrder: option.sortOrder,
      ingredientId: option.ingredientId ?? null,
      quantityDelta: Number(option.quantityDelta ?? 0),
    }));

export default function ProductOptionsEditor({
  productId,
  options,
}: ProductOptionsEditorProps) {
  const [rows, setRows] = useState<OptionRow[]>(() => toRows(options));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const updateOptions = useUpdateProductOptions();
  const { data: ingredientsData } = useIngredients({ limit: 100 });
  const ingredients = ingredientsData?.data ?? [];

  useEffect(() => {
    setRows(toRows(options));
    setSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const updateRow = (key: number, patch: Partial<OptionRow>) => {
    setSaved(false);
    setError(null);
    setRows((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const next = { ...row, ...patch };
        // Un "quitar ingrediente" nunca puede tener recargo.
        if (next.type === "remove") next.priceDelta = 0;
        // Tamaños y sabores no afectan el consumo de ingredientes.
        if (!affectsConsumption(next.type)) {
          next.ingredientId = null;
          next.quantityDelta = 0;
        }
        return next;
      }),
    );
  };

  const addRow = () => {
    setSaved(false);
    setError(null);
    setRows((prev) => [
      ...prev,
      {
        key: nextKey++,
        type: "extra",
        name: "",
        priceDelta: 0,
        isAvailable: true,
        sortOrder: prev.length,
        ingredientId: null,
        quantityDelta: 0,
      },
    ]);
  };

  const removeRow = (key: number) => {
    setSaved(false);
    setError(null);
    setRows((prev) => prev.filter((row) => row.key !== key));
  };

  const handleSave = async () => {
    setError(null);
    const invalid = rows.find((row) => row.name.trim().length === 0);
    if (invalid) {
      setError("Todas las opciones necesitan un nombre.");
      return;
    }

    const inconsistent = rows.find((row) => {
      if (!affectsConsumption(row.type) || !row.ingredientId) return false;
      if (row.type === "extra") return row.quantityDelta < 1;
      return row.quantityDelta > -1;
    });
    if (inconsistent) {
      setError(
        "Los adicionales consumen al menos 1 unidad y las remociones al menos -1.",
      );
      return;
    }

    try {
      await updateOptions.mutateAsync({
        id: productId,
        options: rows.map((row, index) => ({
          type: row.type,
          name: row.name.trim(),
          priceDelta: row.type === "remove" ? 0 : Number(row.priceDelta) || 0,
          isAvailable: row.isAvailable,
          sortOrder: index,
          ingredientId: affectsConsumption(row.type)
            ? row.ingredientId
            : null,
          quantityDelta: affectsConsumption(row.type)
            ? Number(row.quantityDelta) || 0
            : 0,
        })),
      });
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="@container bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
      <div className="bg-ink text-white px-4 sm:px-6 py-5 border-b border-ink-light flex items-start justify-between gap-4">
        <SectionHeader
          title="Personalizaciones"
          subtitle="Opciones que el cliente elige al agregar el producto al carrito."
        />
      </div>

      <div className="p-4 sm:p-6 grid gap-4">
        {error && (
          <div
            role="alert"
            className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full"
          >
            {error}
          </div>
        )}

        {rows.length === 0 && (
          <p className="text-sm text-white/60">
            Este producto no tiene personalizaciones: se agrega al carrito
            directo, con su precio base.
          </p>
        )}

        {rows.map((row) => (
          <div
            key={row.key}
            className="grid gap-3 bg-black/30 border border-white/10 rounded-2xl p-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.6fr_auto] gap-3 items-end">
              <InputSelect
                label="Tipo"
                value={row.type}
                onChange={(value) =>
                  updateRow(row.key, { type: value as ProductOptionType })
                }
                options={TYPE_OPTIONS}
                size="md"
              />
              <Input
                label="Nombre"
                placeholder={row.type === "remove" ? "Cebolla" : "Cheddar"}
                value={row.name}
                onChange={(event) => updateRow(row.key, { name: event.target.value })}
              />
              <Button
                type="button"
                onClick={() => removeRow(row.key)}
                variant="secondary"
                size="iconSm"
                className="justify-self-start sm:justify-self-end"
                aria-label={`Eliminar opción ${row.name || TYPE_LABEL[row.type]}`}
              >
                <Trash2 className="w-5 h-5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 @3xl:grid-cols-[0.8fr_1.4fr_0.8fr_1fr] gap-3 items-end">
              <Input
                label="Recargo ($)"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                disabled={row.type === "remove"}
                value={row.type === "remove" ? 0 : row.priceDelta}
                onChange={(event) =>
                  updateRow(row.key, { priceDelta: Number(event.target.value) })
                }
              />

              {affectsConsumption(row.type) && (
                <>
                  <InputSelect
                    label="Ingrediente"
                    value={row.ingredientId ?? ""}
                    onChange={(ingredientId) =>
                      updateRow(row.key, {
                        ingredientId: ingredientId || null,
                        quantityDelta:
                          ingredientId &&
                          (row.quantityDelta === 0 ||
                            (row.type === "extra" && row.quantityDelta < 0) ||
                            (row.type === "remove" && row.quantityDelta > 0))
                            ? row.type === "remove"
                              ? -1
                              : 1
                            : row.quantityDelta,
                      })
                    }
                    options={[
                      { value: "", label: "Sin ingrediente" },
                      ...ingredients
                        .filter((ingredient) => ingredient.isActive !== false)
                        .map((ingredient) => ({
                          value: ingredient.id,
                          label: `${ingredient.name} (${ingredient.unit})`,
                        })),
                    ]}
                    size="md"
                  />
                  <Input
                    label="Consumo"
                    type="number"
                    step="1"
                    inputMode="numeric"
                    placeholder={row.type === "remove" ? "-1" : "1"}
                    value={row.quantityDelta}
                    onChange={(event) =>
                      updateRow(row.key, {
                        quantityDelta: Number(event.target.value),
                      })
                    }
                  />
                </>
              )}

              <div className="flex items-center justify-between sm:justify-start @3xl:col-start-4 gap-3 h-12">
                <span className="text-xs font-bold text-white/70">
                  Disponible
                </span>
                <InputToggle
                  id={`option-available-${row.key}`}
                  checked={row.isAvailable}
                  onChange={() =>
                    updateRow(row.key, { isAvailable: !row.isAvailable })
                  }
                  label="Disponible"
                />
              </div>
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" onClick={addRow} variant="secondary" size="sm">
            <Plus className="w-4 h-4" aria-hidden="true" />
            Agregar opción
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            variant="primary"
            size="sm"
            disabled={updateOptions.isPending}
          >
            {updateOptions.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" aria-hidden="true" />
            )}
            {saved ? "Guardado ✓" : "Guardar personalizaciones"}
          </Button>
          <p className="text-xs text-white/50 basis-full sm:basis-auto">
            Tamaño y sabor son obligatorios para el cliente si los ofreces.
            "Quitar ingrediente" nunca descuenta.
          </p>
        </div>
      </div>
    </div>
  );
}
