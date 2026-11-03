import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import ErrorState from "../../components/ui/ErrorState";
import { Input } from "../../components/ui/Input";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import ProductBranchSelector from "../../components/admin/ProductBranchSelector";
import { ApiError, getErrorMessage } from "../../services/api";
import {
  useCreateIngredient,
  useIngredient,
  useUpdateIngredient,
} from "../../services/ingredients";
import { useBranches } from "../../services/branches";
import {
  ingredientFormSchema,
  type IngredientFormData,
} from "../../schemas/adminIngrediente.schemas";

export default function AdminIngredienteFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    data: existing,
    isLoading: loading,
    error: loadError,
    refetch,
  } = useIngredient(id || "");
  const createIngredient = useCreateIngredient();
  const updateIngredient = useUpdateIngredient();
  const { data: branchesData } = useBranches({ limit: 100 });
  const branches = branchesData?.data ?? [];

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IngredientFormData>({
    resolver: zodResolver(ingredientFormSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      unit: "unidad",
      minStockAlertDefault: 5,
      isActive: true,
      branchIds: [],
    },
  });

  const watched = watch();
  const branchIds = watched.branchIds ?? [];

  useEffect(() => {
    if (isEditing && existing) {
      reset({
        name: existing.name,
        unit: existing.unit,
        minStockAlertDefault: existing.minStockAlertDefault,
        isActive: existing.isActive,
        branchIds: (existing.branchStocks ?? [])
          .filter((row) => row.isAvailable)
          .map((row) => row.branchId),
      });
    }
  }, [isEditing, existing, reset]);

  const onSubmit = async (data: IngredientFormData) => {
    setServerError(null);
    try {
      const payload = {
        name: data.name,
        unit: data.unit,
        minStockAlertDefault: Number(data.minStockAlertDefault),
        isActive: data.isActive,
        branchIds: data.branchIds,
      };
      if (isEditing && id) {
        await updateIngredient.mutateAsync({ id, ...payload });
      } else {
        await createIngredient.mutateAsync(payload);
      }
      navigate("/admin/ingredientes");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            setError((i.field as keyof IngredientFormData) || "name", {
              type: "server",
              message: i.message,
            });
          });
          setServerError("Revisá los campos marcados en rojo.");
        } else setServerError(err.message);
      } else setServerError(getErrorMessage(err));
    }
  };

  if (isEditing && loading)
    return (
      <div className="max-w-4xl mx-auto animate-pulse motion-reduce:animate-none space-y-4">
        <div className="h-8 bg-cream/10 rounded-xl w-56" />
        <div className="h-130 bg-cream/5 rounded-20" />
      </div>
    );
  if (isEditing && loadError)
    return (
      <div className="max-w-4xl mx-auto">
        <ErrorState
          title="No pudimos cargar el ingrediente"
          error={loadError}
          onRetry={() => refetch()}
        />
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Ingredientes", to: "/admin/ingredientes" },
          { label: isEditing ? "Editar ingrediente" : "Nuevo ingrediente" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title={isEditing ? "Editar ingrediente" : "Nuevo ingrediente"}
            subtitle="Los ingredientes son globales: elegí en qué sucursales se usan."
          />
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {serverError && (
            <div
              role="alert"
              className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full"
            >
              {serverError}
            </div>
          )}

          <Input
            label="Nombre"
            required
            placeholder="Medallón de carne"
            {...register("name")}
            error={errors.name?.message as string}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <Input
              label="Unidad"
              required
              placeholder="medallón, feta, unidad..."
              {...register("unit")}
              error={errors.unit?.message as string}
            />

            <Input
              label="Alerta de stock mínimo"
              required
              type="number"
              step="1"
              min="0"
              inputMode="numeric"
              {...register("minStockAlertDefault")}
              error={errors.minStockAlertDefault?.message as string}
            />
          </div>

          <p className="text-xs text-white/50 -mt-1">
            La alerta mínima se aplica por defecto a las sucursales nuevas; se
            puede ajustar por sucursal en Control de Stock.
          </p>

          <ProductBranchSelector
            value={branchIds}
            onChange={(ids) =>
              setValue("branchIds", ids, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
            branches={branches}
            error={errors.branchIds?.message as string}
          />

          <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
            <label
              htmlFor="toggle-ingrediente"
              className="text-sm font-bold text-white cursor-pointer"
            >
              {watched.isActive ? "Activo" : "Desactivado"}
            </label>
            <InputToggle
              id="toggle-ingrediente"
              checked={watched.isActive}
              onChange={() => setValue("isActive", !watched.isActive)}
              label="Ingrediente activo"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              to="/admin/ingredientes"
              variant="secondary"
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={
                isSubmitting ||
                createIngredient.isPending ||
                updateIngredient.isPending
              }
              className="flex-1"
            >
              {(isSubmitting ||
                createIngredient.isPending ||
                updateIngredient.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isEditing ? "Guardar cambios" : "Crear ingrediente"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
