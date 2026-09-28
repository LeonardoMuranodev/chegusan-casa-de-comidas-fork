import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, X } from "lucide-react";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import ErrorState from "../../components/ui/ErrorState";
import { Input } from "../../components/ui/Input";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import { ApiError, getErrorMessage } from "../../services/api";
import {
  useCategory,
  useCreateCategory,
  useUpdateCategory,
} from "../../services/categories";

const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(120, "Máximo 120 caracteres"),
  imageUrl: z
    .string()
    .trim()
    .url("URL inválida")
    .max(500, "Máximo 500")
    .optional()
    .transform((v) => (v?.trim() ? v : null)),
  isActive: z.boolean(),
});

type CategoryFormData = z.infer<typeof categoryFormSchema>;

export default function AdminCategoriaFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    data: existing,
    isLoading: loading,
    error: loadError,
    refetch,
  } = useCategory(id || "");
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categoryFormSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      imageUrl: null as unknown as string | null,
      isActive: true,
    },
  });

  const watched = watch();

  useEffect(() => {
    if (isEditing && existing) {
      reset({
        name: existing.name,
        imageUrl: existing.imageUrl ?? (null as unknown as string | null),
        isActive: existing.isActive,
      });
    }
  }, [isEditing, existing, reset]);

  const onSubmit = async (data: CategoryFormData) => {
    setServerError(null);
    try {
      const payload = {
        name: data.name,
        imageUrl: data.imageUrl || null,
        isActive: data.isActive,
      };
      if (isEditing && id) await updateCategory.mutateAsync({ id, ...payload });
      else await createCategory.mutateAsync(payload);
      navigate("/admin/categorias");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            setError((i.field as keyof CategoryFormData) || "name", {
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
          title="No pudimos cargar la categoría"
          error={loadError}
          onRetry={() => refetch()}
        />
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Categorías", to: "/admin/categorias" },
          { label: isEditing ? "Editar categoría" : "Nueva categoría" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title={isEditing ? "Editar categoría" : "Nueva categoría"}
            subtitle="Completá los datos de la categoría."
          />
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {serverError && (
            <div role="alert" className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          <Input
            label="Nombre"
            required
            placeholder="Ej: Hamburguesas"
            {...register("name")}
            error={errors.name?.message as string}
          />

          <div className="grid gap-3">
            <label
              htmlFor="imageUrl"
              className="text-xs font-bold tracking-widest text-white/70"
            >
              Imagen URL (opcional)
            </label>
            {watched.imageUrl && (
              <img
                src={watched.imageUrl}
                alt="Vista previa de la imagen de la categoría"
                className="w-full h-48 object-cover rounded-2xl border border-white/15"
              />
            )}
            <Input
              id="imageUrl"
              type="url"
              autoComplete="url"
              inputMode="url"
              placeholder="https://images.unsplash.com/..."
              value={watched.imageUrl ?? ""}
              onChange={(event) =>
                setValue("imageUrl", event.target.value, { shouldValidate: true })
              }
              error={errors.imageUrl?.message as string}
            />
            {watched.imageUrl && (
              <Button
                type="button"
                onClick={() =>
                  setValue("imageUrl", null as unknown as string | null, {
                    shouldValidate: true,
                  })
                }
                variant="link"
              >
                <X className="w-3 h-3" aria-hidden="true" /> Quitar imagen
              </Button>
            )}
          </div>

          <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
            <label
              htmlFor="toggle-categoria"
              className="text-sm font-bold text-white cursor-pointer"
            >
              Categoría activa
            </label>
            <InputToggle
              id="toggle-categoria"
              checked={watched.isActive}
              onChange={() => setValue("isActive", !watched.isActive)}
              label="Categoría activa"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              to="/admin/categorias"
              variant="secondary"
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                createCategory.isPending ||
                updateCategory.isPending
              }
              variant="primary"
              className="flex-1"
            >
              {(isSubmitting ||
                createCategory.isPending ||
                updateCategory.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isEditing ? "Guardar cambios" : "Crear categoría"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}


