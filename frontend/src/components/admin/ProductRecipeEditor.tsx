import { Link } from "react-router-dom";
import { Plus, Trash2, UtensilsCrossed } from "lucide-react";
import Button from "../ui/Button";
import { Input } from "../ui/Input";
import { InputSelect } from "../ui/InputSelect";
import type { Ingredient } from "../../types/ingredient";

export interface RecipeRow {
  ingredientId: string;
  quantity: number;
}

interface ProductRecipeEditorProps {
  value: RecipeRow[];
  onChange: (rows: RecipeRow[]) => void;
  ingredients: Ingredient[];
  error?: string;
  disabled?: boolean;
}

export default function ProductRecipeEditor({
  value,
  onChange,
  ingredients,
  error,
  disabled = false,
}: ProductRecipeEditorProps) {
  const activeIngredients = ingredients.filter(
    (ingredient) => ingredient.isActive !== false,
  );

  const options = activeIngredients.map((ingredient) => ({
    value: ingredient.id,
    label: `${ingredient.name} (${ingredient.unit})`,
  }));

  const updateRow = (index: number, patch: Partial<RecipeRow>) => {
    onChange(
      value.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    );
  };

  const addRow = () => {
    const used = new Set(value.map((row) => row.ingredientId));
    const next = activeIngredients.find(
      (ingredient) => !used.has(ingredient.id),
    );
    onChange([
      ...value,
      { ingredientId: next?.id ?? "", quantity: 1 },
    ]);
  };

  const removeRow = (index: number) => {
    onChange(value.filter((_, rowIndex) => rowIndex !== index));
  };

  const duplicated = value.some(
    (row, index) =>
      row.ingredientId &&
      value.findIndex((other) => other.ingredientId === row.ingredientId) !==
        index,
  );

  return (
    <fieldset className="grid gap-3" disabled={disabled}>
      <div>
        <legend className="text-xs font-bold tracking-widest text-white/70">
          Receta *
        </legend>
        <p className="text-xs text-white/50 mt-1">
          Ingredientes que consume una unidad del producto. El stock del
          producto se calcula solo con estas cantidades.
        </p>
      </div>

      {activeIngredients.length === 0 ? (
        <div className="bg-black/40 border-1.5 border-white/15 rounded-2xl p-5 text-center">
          <UtensilsCrossed
            className="w-8 h-8 mx-auto mb-2 text-cream/30"
            aria-hidden="true"
          />
          <p className="text-sm text-white/60">
            Todavía no hay ingredientes cargados.
          </p>
          <Link
            to="/admin/ingredientes/nuevo"
            className="inline-block mt-2 text-sm font-bold text-brand hover:underline"
          >
            Crear el primer ingrediente
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {value.map((row, index) => (
            <div
              key={index}
              className="grid grid-cols-1 sm:grid-cols-[1.6fr_1fr_auto] gap-3 items-end bg-black/30 border border-white/10 rounded-2xl p-4"
            >
              <InputSelect
                label="Ingrediente"
                value={row.ingredientId}
                onChange={(ingredientId) =>
                  updateRow(index, { ingredientId })
                }
                options={options}
                placeholder="Seleccioná ingrediente"
                size="md"
              />
              <Input
                label="Cantidad por unidad"
                type="number"
                step="1"
                min="1"
                inputMode="numeric"
                value={row.quantity}
                onChange={(event) =>
                  updateRow(index, {
                    quantity: Number(event.target.value),
                  })
                }
              />
              <Button
                type="button"
                onClick={() => removeRow(index)}
                variant="secondary"
                size="iconSm"
                aria-label={`Eliminar ingrediente ${
                  activeIngredients.find(
                    (ingredient) => ingredient.id === row.ingredientId,
                  )?.name ?? index + 1
                }`}
              >
                <Trash2 className="w-5 h-5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={addRow}
          variant="secondary"
          size="sm"
          disabled={activeIngredients.length === 0}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Agregar ingrediente
        </Button>
        <p className="text-xs text-white/50">
          Las cantidades son enteras (medallones, fetas, unidades).
        </p>
      </div>

      {duplicated && (
        <p role="alert" className="text-xs font-bold text-brand">
          Hay un ingrediente repetido en la receta.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-bold text-brand">
          {error}
        </p>
      )}
    </fieldset>
  );
}
