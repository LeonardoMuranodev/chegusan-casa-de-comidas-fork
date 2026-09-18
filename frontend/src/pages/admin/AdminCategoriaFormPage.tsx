import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, X } from "lucide-react";
import { useCategory, useCreateCategory, useUpdateCategory } from "../../services/categories";
import { ApiError, getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import AdminToggle from "../../components/admin/AdminToggle";

const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Mínimo 2 caracteres").max(120, "Máximo 120 caracteres"),
  imageUrl: z.string().trim().url("URL inválida").max(500, "Máximo 500").optional().transform((v) => (v?.trim() ? v : null)),
  isActive: z.boolean(),
});

type CategoryFormData = z.infer<typeof categoryFormSchema>;

export default function AdminCategoriaFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: existing, isLoading: loading, error: loadError, refetch } = useCategory(id || "");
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
    defaultValues: { name: "", imageUrl: null as unknown as string | null, isActive: true },
  });

  const watched = watch();

  useEffect(() => {
    if (isEditing && existing) {
      reset({ name: existing.name, imageUrl: existing.imageUrl ?? (null as unknown as string | null), isActive: existing.isActive });
    }
  }, [isEditing, existing, reset]);

  const onSubmit = async (data: CategoryFormData) => {
    setServerError(null);
    try {
      const payload = { name: data.name, imageUrl: data.imageUrl || null, isActive: data.isActive };
      if (isEditing && id) await updateCategory.mutateAsync({ id, ...payload });
      else await createCategory.mutateAsync(payload);
      navigate("/admin/categorias");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            setError((i.field as keyof CategoryFormData) || "name", { type: "server", message: i.message });
          });
          setServerError("Revisá los campos marcados en rojo.");
        } else setServerError(err.message);
      } else setServerError(getErrorMessage(err));
    }
  };

  if (isEditing && loading)
    return (
      <div className="max-w-3xl mx-auto animate-pulse space-y-4">
        <div className="h-8 bg-cream/10 rounded-xl w-56" />
        <div className="h-[520px] bg-cream/5 rounded-20" />
      </div>
    );
  if (isEditing && loadError)
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorState title="No pudimos cargar la categoría" error={loadError} onRetry={() => refetch()} />
      </div>
    );

  const inputClass = (field: keyof CategoryFormData) =>
    `w-full h-11 bg-cream/5 border-1.5 rounded-full px-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/60 ${
      errors[field] ? "border-brand" : "border-cream/15"
    }`;

  return (
    <div className="max-w-3xl mx-auto">
      <Link to="/admin/categorias" className="inline-flex items-center gap-2 text-sm text-cream/60 hover:text-cream mb-6 transition">
        <ArrowLeft className="w-4 h-4" /> Volver a categorías
      </Link>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <span className="font-display font-bold text-xl uppercase tracking-wider">
            {isEditing ? "Editar categoría" : "Nueva categoría"}
          </span>
        </div>

        <form className="p-6 grid gap-6" onSubmit={handleSubmit(onSubmit)} noValidate>
          {serverError && (
            <div className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest text-cream/60">NOMBRE *</span>
            <input type="text" placeholder="Ej: Hamburguesas" {...register("name")} className={inputClass("name")} />
            {errors.name && <span className="text-12 text-brand font-bold">{errors.name.message as string}</span>}
          </label>

          <div className="grid gap-3">
            <span className="text-xs font-bold tracking-widest text-cream/60">IMAGEN URL (opcional)</span>
            {watched.imageUrl && (
              <img src={watched.imageUrl} alt="Preview" className="w-full h-48 object-cover rounded-2xl border border-cream/15" />
            )}
            <input
              type="text"
              placeholder="https://images.unsplash.com/..."
              value={watched.imageUrl ?? ""}
              onChange={(e) => setValue("imageUrl", e.target.value, { shouldValidate: true })}
              className={inputClass("imageUrl")}
            />
            {errors.imageUrl && <span className="text-12 text-brand font-bold">{errors.imageUrl.message as string}</span>}
            {watched.imageUrl && (
              <button
                type="button"
                onClick={() => setValue("imageUrl", null as unknown as string | null, { shouldValidate: true })}
                className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer w-fit"
              >
                <X className="w-3 h-3" /> Quitar imagen
              </button>
            )}
          </div>

          <div className="flex items-center justify-between bg-cream/5 border border-cream/15 rounded-full px-4 py-3">
            <span className="text-sm font-bold text-cream">Categoría activa</span>
            <AdminToggle checked={watched.isActive} onChange={() => setValue("isActive", !watched.isActive)} label="Activa" />
          </div>

          <div className="flex gap-3 pt-2">
            <Link
              to="/admin/categorias"
              className="flex-1 bg-white text-ink border-1.5 border-ink-light font-bold py-3 rounded-full hover:bg-zinc-200 transition text-center"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || createCategory.isPending || updateCategory.isPending}
              className="flex-1 bg-brand text-white border-1.5 border-brand font-bold py-3 rounded-full hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {(isSubmitting || createCategory.isPending || updateCategory.isPending) && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditing ? "Guardar cambios" : "Crear categoría"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
