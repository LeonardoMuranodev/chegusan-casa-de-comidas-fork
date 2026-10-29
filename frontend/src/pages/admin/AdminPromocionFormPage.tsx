import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, X } from "lucide-react";
import DayPicker from "../../components/admin/DayPicker";
import ProductMultiSelect from "../../components/admin/ProductMultiSelect";
import PromotionBadge from "../../components/admin/PromotionBadge";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import ErrorState from "../../components/ui/ErrorState";
import FieldError from "../../components/ui/FieldError";
import { Input } from "../../components/ui/Input";
import { InputSelect } from "../../components/ui/InputSelect";
import { InputTextarea } from "../../components/ui/InputTextarea";
import { InputTime } from "../../components/ui/InputTime";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import { ApiError, getErrorMessage } from "../../services/api";
import { useBranches } from "../../services/branches";
import {
  useCreatePromotion,
  usePromotion,
  useUpdatePromotion,
} from "../../services/promotions";
import { PROMOTION_TYPES, PromotionType } from "../../types/promotion";
import type { Product } from "../../types/product";
import { DRINK_CATEGORY_NAME } from "../../utils/promotion";
import {
  promotionFormSchema,
  type PromotionFormData,
} from "../../schemas/adminPromocion.schemas";

const scrollToErrors = () => {
  const firstError = document.querySelector("[data-field-error]");
  firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
};

export default function AdminPromocionFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    data: existingPromo,
    isLoading: loadingPromo,
    error: loadError,
    refetch,
  } = usePromotion(id || "");
  const createPromotion = useCreatePromotion();
  const updatePromotion = useUpdatePromotion();
  const { data: branchesData } = useBranches({ limit: 100, isActive: true });

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PromotionFormData>({
    resolver: zodResolver(promotionFormSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      type: "two_for_one",
      description: "",
      validDays: [],
      startTime: "18:00",
      endTime: "23:00",
      imageUrl: "",
      isActive: true,
      branchId: "",
      productIds: [],
    },
  });

  const watched = {
    name: watch("name"),
    type: watch("type"),
    description: watch("description"),
    validDays: watch("validDays"),
    startTime: watch("startTime"),
    endTime: watch("endTime"),
    imageUrl: watch("imageUrl"),
    isActive: watch("isActive"),
    branchId: watch("branchId"),
    productIds: watch("productIds"),
  };
  const initializingPromoId = useRef<string | null>(null);

  const isHappyHour = watched.type === "happy_hour";
  const drinkFilter = (product: Product) =>
    product.category?.name === DRINK_CATEGORY_NAME;

  useEffect(() => {
    if (isEditing && existingPromo) {
      if (initializingPromoId.current === existingPromo.id) return;
      initializingPromoId.current = existingPromo.id;
      reset({
        name: existingPromo.name,
        type: existingPromo.type,
        description: existingPromo.description ?? "",
        validDays: existingPromo.validDays,
        startTime: existingPromo.startTime.slice(0, 5),
        endTime: existingPromo.endTime.slice(0, 5),
        imageUrl: existingPromo.imageUrl ?? "",
        isActive: existingPromo.isActive,
        branchId: existingPromo.branchId ?? "",
        productIds: existingPromo.products?.map((promo) => promo.id) ?? [],
      });
    }
  }, [isEditing, existingPromo, reset]);

  const onSubmit = async (data: PromotionFormData) => {
    setServerError(null);
    try {
      const payload: PromotionFormData = { ...data };
      if (isEditing && id) {
        await updatePromotion.mutateAsync({ id, ...payload });
      } else {
        await createPromotion.mutateAsync(payload);
      }
      navigate("/admin/promociones");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: any) => {
            const target = String(issue.field || "name");
            setError(target as keyof PromotionFormData, {
              type: "server",
              message: issue.message,
            });
          });
          setServerError("Por favor, revisá los campos marcados en rojo.");
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError(getErrorMessage(err));
      }
      setTimeout(scrollToErrors, 0);
    }
  };

  if (isEditing && loadingPromo) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="animate-pulse motion-reduce:animate-none space-y-4">
          <div className="h-8 bg-cream/10 rounded-xl w-56" />
          <div className="h-105 bg-cream/5 rounded-20" />
        </div>
      </div>
    );
  }

  if (isEditing && loadError) {
    return (
      <div className="max-w-4xl mx-auto">
        <ErrorState
          title="No pudimos cargar la promoción"
          error={loadError}
          onRetry={() => refetch()}
          retryLabel="Reintentar"
          actionTo="/admin/promociones"
          actionLabel="Volver a promociones"
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Promociones", to: "/admin/promociones" },
          { label: isEditing ? "Editar promoción" : "Nueva promoción" },
        ]}
      />

        <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
          <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
            <SectionHeader
              title={isEditing ? "Editar promoción" : "Nueva promoción"}
              subtitle="Configurá los datos de la promoción."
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <Input
                label="Nombre de la promoción"
                required
                placeholder="Ej: 2x1 en Doble Chegusan"
                {...register("name")}
                error={errors.name?.message as string}
              />

              <InputSelect
                label="Tipo"
                required
                value={watched.type}
                onChange={(value) =>
                  setValue("type", value as PromotionType, { shouldValidate: true })
                }
                options={PROMOTION_TYPES.map((promoType) => ({
                  value: promoType,
                  label: promoType,
                  node: <PromotionBadge type={promoType as PromotionType} />,
                }))}
                size="md"
                error={errors.type?.message as string}
              />
            </div>

            <div className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-white/70">
                Validez (días) *
              </span>
              <DayPicker
                value={watched.validDays}
                onChange={(days) =>
                  setValue("validDays", days, { shouldValidate: true })
                }
              />
              <FieldError message={errors.validDays?.message} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <InputTime
                label="Desde"
                required
                value={watched.startTime}
                onChange={(value) => setValue("startTime", value)}
                onBlurValue={(value) =>
                  setValue("startTime", value, { shouldValidate: true })
                }
                error={errors.startTime?.message as string}
              />
              <InputTime
                label="Hasta"
                required
                value={watched.endTime}
                onChange={(value) => setValue("endTime", value)}
                onBlurValue={(value) =>
                  setValue("endTime", value, { shouldValidate: true })
                }
                error={errors.endTime?.message as string}
              />
            </div>

            <div className="grid gap-1.5">
              <InputSelect
                label="Sucursal"
                value={watched.branchId ?? ""}
                onChange={(value) => {
                  if ((watched.branchId ?? "") !== value) {
                    setValue("productIds", [], { shouldValidate: false });
                  }
                  setValue("branchId", value, { shouldValidate: true });
                }}
                options={[
                  { value: "", label: "Todas las sucursales (global)" },
                  ...(branchesData?.data.map((branch) => ({
                    value: branch.id,
                    label: branch.name,
                  })) || []),
                ]}
                placeholder="Todas las sucursales (global)"
                size="md"
                error={errors.branchId?.message as string}
              />
              <p className="text-xs text-white/50">
                Sin sucursal, la promoción aplica a todas (global).
              </p>
            </div>

            <InputTextarea
              label="Descripción"
              placeholder="Contanos de qué trata la promo..."
              {...register("description")}
              error={errors.description?.message as string}
            />

            <div>
              <ProductMultiSelect
                value={watched.productIds}
                onChange={(ids) =>
                  setValue("productIds", ids, { shouldValidate: errors.productIds ? true : false })
                }
                label={
                  isHappyHour
                    ? "Solo bebidas (Happy Hour)"
                    : "Productos incluidos"
                }
                filter={isHappyHour ? drinkFilter : undefined}
                branchId={watched.branchId || undefined}
              />
              <FieldError
                message={errors.productIds?.message}
                className="mt-1"
              />
            </div>

            <div>
              <label
                htmlFor="imageUrl"
                className="block text-xs font-bold tracking-widest text-white/70 mb-2"
              >
                Imagen URL
              </label>
              {watched.imageUrl && (
                <img
                  src={watched.imageUrl}
                  alt="Vista previa de la imagen de la promoción"
                  className="w-full h-48 object-cover rounded-2xl border border-white/15 mb-2"
                />
              )}
              <div className="flex gap-2">
                <Input
                  id="imageUrl"
                  type="url"
                  autoComplete="url"
                  inputMode="url"
                  placeholder="https://images.unsplash.com/..."
                  value={watched.imageUrl ?? ""}
                  onChange={(event) =>
                    setValue("imageUrl", event.target.value, {
                      shouldValidate: true,
                    })
                  }
                  error={errors.imageUrl?.message as string}
                />
                {watched.imageUrl && (
                  <Button
                    type="button"
                    onClick={() =>
                      setValue("imageUrl", "", { shouldValidate: true })
                    }
                    variant="link"
                    title="Quitar imagen"
                  >
                    <X className="w-4 h-4" aria-hidden="true" /> Quitar imagen
                  </Button>
                )}
              </div>
              <FieldError message={errors.imageUrl?.message} className="mt-1" />
            </div>

            <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
              <label
                htmlFor="toggle-promocion"
                className="text-sm font-bold text-white cursor-pointer"
              >
                Promoción activa
              </label>
              <InputToggle
                id="toggle-promocion"
                checked={watched.isActive}
                onChange={() =>
                  setValue("isActive", !watched.isActive, {
                    shouldValidate: true,
                  })
                }
                label="Promoción activa"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                to="/admin/promociones"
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
                  createPromotion.isPending ||
                  updatePromotion.isPending
                }
                className="flex-1"
              >
                {isSubmitting ||
                createPromotion.isPending ||
                updatePromotion.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Guardando...
                  </>
                ) : isEditing ? (
                  "Guardar cambios"
                ) : (
                  "Crear promoción"
                )}
              </Button>
            </div>
          </form>
        </div>
    </div>
  );
}


