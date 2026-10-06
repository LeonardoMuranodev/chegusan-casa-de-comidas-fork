import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import Button from "../ui/Button";
import { Input } from "../ui/Input";
import { InputSelect } from "../ui/InputSelect";
import InputToggle from "../ui/InputToggle";
import SectionHeader from "../ui/SectionHeader";
import { getErrorMessage } from "../../services/api";
import { useUpdateProductOptions } from "../../services/adminProducts";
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
    }));

export default function ProductOptionsEditor({
  productId,
  options,
}: ProductOptionsEditorProps) {
  const [rows, setRows] = useState<OptionRow[]>(() => toRows(options));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const updateOptions = useUpdateProductOptions();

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
    try {
      await updateOptions.mutateAsync({
        id: productId,
        options: rows.map((row, index) => ({
          type: row.type,
          name: row.name.trim(),
          priceDelta: row.type === "remove" ? 0 : Number(row.priceDelta) || 0,
          isAvailable: row.isAvailable,
          sortOrder: index,
        })),
      });
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
      <div className="bg-ink text-white px-6 py-5 border-b border-ink-light flex items-start justify-between gap-4">
        <SectionHeader
          title="Personalizaciones"
          subtitle="Opciones que el cliente elige al agregar el producto al carrito."
        />
      </div>

      <div className="p-6 grid gap-4">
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
            className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_1fr_auto_auto] gap-3 items-end bg-black/30 border border-white/10 rounded-2xl p-4"
          >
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
              placeholder={
                row.type === "remove" ? "Cebolla" : "Cheddar"
              }
              value={row.name}
              onChange={(event) => updateRow(row.key, { name: event.target.value })}
            />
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
            <div className="flex items-center justify-between sm:justify-start gap-3 h-12">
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
            <Button
              type="button"
              onClick={() => removeRow(row.key)}
              variant="secondary"
              size="iconSm"
              aria-label={`Eliminar opción ${row.name || TYPE_LABEL[row.type]}`}
            >
              <Trash2 className="w-5 h-5" />
            </Button>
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
