import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import ErrorState from "../../components/ui/ErrorState";
import { Input } from "../../components/ui/Input";
import { InputSelect } from "../../components/ui/InputSelect";
import { InputTextarea } from "../../components/ui/InputTextarea";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import ProductOptionsEditor from "../../components/admin/ProductOptionsEditor";
import ProductRecipeEditor, {
  type RecipeRow,
} from "../../components/admin/ProductRecipeEditor";
import ProductBranchSelector from "../../components/admin/ProductBranchSelector";
import { ApiError, getErrorMessage } from "../../services/api";
import {
  useAdminProduct,
  useCreateProduct,
  useUpdateProduct,
} from "../../services/adminProducts";
import { useCategories } from "../../services/categories";
import { useIngredients } from "../../services/ingredients";
import { useBranches } from "../../services/branches";
import {
  productFormSchema,
  type ProductFormData,
} from "../../schemas/adminProducto.schemas";

export default function AdminProductoFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    data: existing,
    isLoading: loading,
    error: loadError,
    refetch,
  } = useAdminProduct(id || "");
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const { data: categoriesData } = useCategories({
    limit: 100,
    isActive: true,
  });
  const { data: ingredientsData } = useIngredients({ limit: 100 });
  const { data: branchesData } = useBranches({ limit: 100 });

  const activeCategories =
    categoriesData?.data.filter((category) => category.isActive) ?? [];
  const ingredients = ingredientsData?.data ?? [];
  const branches = branchesData?.data ?? [];

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      description: null as unknown as string | null,
      price: 0 as unknown as number,
      prepTimeMinutes: 10,
      categoryId: "",
      imageUrl: "",
      isAvailable: true,
      isFeatured: false,
      recipe: [],
      branchIds: [],
    },
  });

  const watched = watch();
  const recipe = (watched.recipe ?? []) as RecipeRow[];
  const branchIds = watched.branchIds ?? [];

  useEffect(() => {
    if (isEditing && existing) {
      reset({
        name: existing.name,
        description: existing.description ?? (null as unknown as string | null),
        price: existing.price,
        prepTimeMinutes: existing.prepTimeMinutes ?? 10,
        categoryId: existing.categoryId,
        imageUrl: existing.imageUrl,
        isAvailable: existing.isAvailable,
        isFeatured: existing.isFeatured ?? false,
        recipe: (existing.recipe ?? []).map((item) => ({
          ingredientId: item.ingredientId,
          quantity: item.quantity,
        })),
        branchIds: (existing.branchProducts ?? [])
          .filter((branchProduct) => branchProduct.isAvailable)
          .map((branchProduct) => branchProduct.branchId),
      });
    }
  }, [isEditing, existing, reset]);

  const onSubmit = async (data: ProductFormData) => {
    setServerError(null);
    try {
      const payload = {
        name: data.name,
        description: data.description || null,
        price: Number(data.price),
        prepTimeMinutes: Number(data.prepTimeMinutes),
        categoryId: data.categoryId,
        imageUrl: data.imageUrl,
        isAvailable: data.isAvailable,
        isFeatured: data.isFeatured,
        recipe: data.recipe.map((item, index) => ({
          ingredientId: item.ingredientId,
          quantity: Number(item.quantity),
          sortOrder: index,
        })),
        branchIds: data.branchIds,
      };
      if (isEditing && id) await updateProduct.mutateAsync({ id, ...payload });
      else await createProduct.mutateAsync(payload);
      navigate("/admin/productos");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            setError((i.field as keyof ProductFormData) || "name", {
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
          title="No pudimos cargar el producto"
          error={loadError}
          onRetry={() => refetch()}
        />
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Productos", to: "/admin/productos" },
          { label: isEditing ? "Editar producto" : "Nuevo producto" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title={isEditing ? "Editar producto" : "Nuevo producto"}
            subtitle="Completá los datos del producto, su receta y sus sucursales."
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
            placeholder="Doble Chegusan"
            {...register("name")}
            error={errors.name?.message as string}
          />

          <InputTextarea
            label="Descripción"
            placeholder="Doble carne, cheddar..."
            {...register("description")}
            error={errors.description?.message as string}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            <Input
              label="Precio"
              required
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              placeholder="9900"
              {...register("price")}
              error={errors.price?.message as string}
            />

            <Input
              label="Preparación (min)"
              required
              type="number"
              step="1"
              min="1"
              max="60"
              inputMode="numeric"
              placeholder="10"
              {...register("prepTimeMinutes")}
              error={errors.prepTimeMinutes?.message as string}
            />

            <InputSelect
              label="Categoría"
              required
              value={watched.categoryId}
              onChange={(value) =>
                setValue("categoryId", value, { shouldValidate: true })
              }
              options={activeCategories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
              placeholder="Seleccioná categoría"
              size="md"
              error={errors.categoryId?.message as string}
            />
          </div>

          <div className="grid gap-3">
            <label
              htmlFor="imageUrl"
              className="text-xs font-bold tracking-widest text-white/70"
            >
              Imagen URL *
            </label>
            {watched.imageUrl && (
              <img
                src={watched.imageUrl}
                alt="Vista previa de la imagen del producto"
                className="w-full h-48 object-cover rounded-2xl border border-white/15"
              />
            )}
            <Input
              id="imageUrl"
              type="url"
              autoComplete="url"
              inputMode="url"
              placeholder="https://images.unsplash.com/..."
              value={watched.imageUrl}
              onChange={(event) =>
                setValue("imageUrl", event.target.value, {
                  shouldValidate: true,
                })
              }
              error={errors.imageUrl?.message as string}
            />
          </div>

          <ProductRecipeEditor
            value={recipe}
            onChange={(rows) =>
              setValue("recipe", rows, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
            ingredients={ingredients}
            error={
              (errors.recipe?.message as string) ||
              (Array.isArray(errors.recipe)
                ? (errors.recipe[0]?.message as string)
                : undefined)
            }
          />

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
              htmlFor="toggle-activo"
              className="text-sm font-bold text-white cursor-pointer"
            >
              {watched.isAvailable ? "Activo" : "Desactivado"}
            </label>
            <InputToggle
              id="toggle-activo"
              checked={watched.isAvailable}
              onChange={() => setValue("isAvailable", !watched.isAvailable)}
              label="Activo"
            />
          </div>

          <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
            <label
              htmlFor="toggle-destacado"
              className="text-sm font-bold text-white cursor-pointer"
            >
              Destacado
            </label>
            <InputToggle
              id="toggle-destacado"
              checked={watched.isFeatured}
              onChange={() => setValue("isFeatured", !watched.isFeatured)}
              label="Destacado"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              to="/admin/productos"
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
                createProduct.isPending ||
                updateProduct.isPending
              }
              className="flex-1"
            >
              {(isSubmitting ||
                createProduct.isPending ||
                updateProduct.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isEditing ? "Guardar cambios" : "Crear producto"}
            </Button>
          </div>
        </form>
      </div>

      {isEditing && id && existing ? (
        <ProductOptionsEditor
          productId={id}
          options={existing.options ?? []}
        />
      ) : (
        <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 px-6 py-5">
          <p className="text-sm text-white/60">
            {isEditing
              ? "Cargando personalizaciones..."
              : "Creá el producto para configurar sus personalizaciones (tamaños, sabores, ingredientes)."}
          </p>
        </div>
      )}
    </div>
  );
}
