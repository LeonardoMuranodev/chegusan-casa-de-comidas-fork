import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, X, ChevronDown, Check } from "lucide-react";
import { useAdminProduct, useCreateProduct, useUpdateProduct } from "../../services/adminProducts";
import { useCategories } from "../../services/categories";
import { ApiError, getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import AdminToggle from "../../components/admin/AdminToggle";

const productFormSchema = z.object({
  name: z.string().trim().min(1, "Mínimo 1 carácter").max(200, "Máximo 200 caracteres"),
  description: z.string().trim().max(5000, "Máximo 5000").optional().transform((v) => (v?.trim() ? v : null)),
  price: z.coerce.number().positive("Precio debe ser positivo"),
  categoryId: z.string().uuid("Categoría inválida"),
  imageUrl: z.string().trim().url("URL inválida").max(500, "Máximo 500").optional().transform((v) => (v?.trim() ? v : null)),
  isAvailable: z.boolean(),
});

type ProductFormData = z.infer<typeof productFormSchema>;

export default function AdminProductoFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);

  const { data: existing, isLoading: loading, error: loadError, refetch } = useAdminProduct(id || "");
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const { data: categoriesData } = useCategories({ limit: 100, isActive: true });

  const activeCategories = categoriesData?.data.filter((c) => c.isActive) ?? [];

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
    defaultValues: { name: "", description: null as unknown as string | null, price: 0 as unknown as number, categoryId: "", imageUrl: null as unknown as string | null, isAvailable: true },
  });

  const watched = watch();

  useEffect(() => {
    if (isEditing && existing) {
      reset({
        name: existing.name,
        description: existing.description ?? (null as unknown as string | null),
        price: existing.price,
        categoryId: existing.categoryId,
        imageUrl: existing.imageUrl ?? (null as unknown as string | null),
        isAvailable: existing.isAvailable,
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
        categoryId: data.categoryId,
        imageUrl: data.imageUrl || null,
        isAvailable: data.isAvailable,
      };
      if (isEditing && id) await updateProduct.mutateAsync({ id, ...payload });
      else await createProduct.mutateAsync(payload);
      navigate("/admin/productos");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            setError((i.field as keyof ProductFormData) || "name", { type: "server", message: i.message });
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
        <ErrorState title="No pudimos cargar el producto" error={loadError} onRetry={() => refetch()} />
      </div>
    );

  const inputClass = (field: keyof ProductFormData) =>
    `w-full h-11 bg-cream/5 border-1.5 rounded-full px-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/60 ${
      errors[field] ? "border-brand" : "border-cream/15"
    }`;

  return (
    <div className="max-w-3xl mx-auto">
      <Link to="/admin/productos" className="inline-flex items-center gap-2 text-sm text-cream/60 hover:text-cream mb-6 transition">
        <ArrowLeft className="w-4 h-4" /> Volver a productos
      </Link>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <span className="font-display font-bold text-xl uppercase tracking-wider">
            {isEditing ? "Editar producto" : "Nuevo producto"}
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
            <input type="text" placeholder="Doble Chegusan" {...register("name")} className={inputClass("name")} />
            {errors.name && <span className="text-12 text-brand font-bold">{errors.name.message as string}</span>}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest text-cream/60">DESCRIPCIÓN</span>
            <textarea
              placeholder="Doble carne, cheddar..."
              {...register("description")}
              className="w-full bg-cream/5 border-1.5 border-cream/15 rounded-2xl px-4 py-3 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/60 min-h-[90px] resize-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-cream/60">PRECIO *</span>
              <input type="number" step="0.01" min="0.01" placeholder="9900" {...register("price")} className={inputClass("price")} />
              {errors.price && <span className="text-12 text-brand font-bold">{errors.price.message as string}</span>}
            </label>

            <div className="grid gap-1.5 relative">
              <span className="text-xs font-bold tracking-widest text-cream/60">CATEGORÍA *</span>
              <button
                type="button"
                onClick={() => setCategoryOpen((o) => !o)}
                className={`w-full h-11 bg-cream/5 border-1.5 rounded-full px-4 flex items-center justify-between text-sm text-cream outline-none focus:border-brand/60 cursor-pointer ${errors.categoryId ? "border-brand" : "border-cream/15"}`}
              >
                <span className={watched.categoryId ? "text-cream" : "text-cream/40"}>
                  {activeCategories.find(c => c.id === watched.categoryId)?.name || "Seleccioná categoría"}
                </span>
                <ChevronDown className={`w-4 h-4 text-cream/50 transition-transform ${categoryOpen ? "rotate-180" : ""}`} />
              </button>

              {categoryOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setCategoryOpen(false)} />
                  <div className="absolute z-50 top-[calc(100%+8px)] left-0 w-full bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl max-h-60 overflow-y-auto">
                    {activeCategories.map((c) => {
                      const isSelected = c.id === watched.categoryId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setValue("categoryId", c.id, { shouldValidate: true });
                            setCategoryOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                            isSelected ? "bg-brand/15 text-brand" : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                          }`}
                        >
                          {c.name}
                          {isSelected && <Check className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              {errors.categoryId && <span className="text-12 text-brand font-bold">{errors.categoryId.message as string}</span>}
            </div>
          </div>

          <div className="grid gap-3">
            <span className="text-xs font-bold tracking-widest text-cream/60">IMAGEN URL</span>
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
            <span className="text-sm font-bold text-cream">Disponible</span>
            <AdminToggle checked={watched.isAvailable} onChange={() => setValue("isAvailable", !watched.isAvailable)} label="Disponible" />
          </div>

          <div className="flex gap-3 pt-2">
            <Link to="/admin/productos" className="flex-1 bg-white text-ink border-1.5 border-ink-light font-bold py-3 rounded-full hover:bg-zinc-200 transition text-center">
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || createProduct.isPending || updateProduct.isPending}
              className="flex-1 bg-brand text-white border-1.5 border-brand font-bold py-3 rounded-full hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {(isSubmitting || createProduct.isPending || updateProduct.isPending) && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditing ? "Guardar cambios" : "Crear producto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
