import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ImagePlus,
  Loader2,
  X,
} from "lucide-react";
import {
  useCreatePromotion,
  usePromotion,
  useUpdatePromotion,
} from "../../services/promotions";
import { ApiError, getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import PromotionCard from "../../components/admin/PromotionCard";
import PromotionBadge from "../../components/admin/PromotionBadge";
import AdminToggle from "../../components/admin/AdminToggle";
import DayPicker from "../../components/admin/DayPicker";
import ProductMultiSelect from "../../components/admin/ProductMultiSelect";
import { PROMOTION_TYPES, PromotionType } from "../../types/promotion";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const promotionFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: "Mínimo 2 caracteres" })
      .max(150, { message: "Máximo 150 caracteres" }),
    type: z.enum(PROMOTION_TYPES, {
      errorMap: () => ({ message: "Seleccioná un tipo" }),
    }),
    description: z
      .string()
      .max(2000, { message: "Máximo 2000 caracteres" })
      .optional()
      .transform((v) => (v?.trim() ? v : null)),
    validDays: z.array(z.number()).min(1, { message: "Seleccioná al menos un día" }),
    startTime: z.string().regex(TIME_REGEX, { message: "Formato HH:mm" }),
    endTime: z.string().regex(TIME_REGEX, { message: "Formato HH:mm" }),
    imageUrl: z
      .string()
      .max(4_000_000, { message: "La imagen es demasiado grande" })
      .optional()
      .transform((v) => (v?.trim() ? v : null)),
    isActive: z.boolean(),
    productIds: z.array(z.string().uuid()).min(1, { message: "Seleccioná al menos un producto" }),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: "El horario de fin debe ser posterior al de inicio",
    path: ["endTime"],
  });

type PromotionFormData = z.infer<typeof promotionFormSchema>;

const scrollToErrors = () => {
  const firstError = document.querySelector(".ring-2,.outline-2,[class*=border-brand]");
  firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
};

function TimeField({
  value,
  onChange,
  onBlurValue,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  onBlurValue?: (v: string) => void;
  invalid?: boolean;
}) {
  const mmRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [hh, mm] = value.split(":");

  const emitPart = (part: "hh" | "mm", digits: string) => {
    const [peerH, peerM] = valueRef.current.split(":");
    onChange(part === "hh" ? `${digits}:${peerM}` : `${peerH}:${digits}`);
    if (part === "hh" && digits.length === 2) mmRef.current?.focus();
  };

  const segmentClass = `w-10 h-11 bg-transparent text-center text-sm font-bold text-cream placeholder:text-cream/30 outline-none`;
  const segmentHandlers = (part: "hh" | "mm", max: number) => ({
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
      if (e.target.value !== digits) e.target.value = digits;
      emitPart(part, digits);
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      const [peerH, peerM] = valueRef.current.split(":");
      const n = Math.min(Number(e.currentTarget.value) || 0, max);
      const padded = String(n).padStart(2, "0");
      const next = part === "hh" ? `${padded}:${peerM}` : `${peerH}:${padded}`;
      onChange(next);
      onBlurValue?.(next);
    },
  });

  return (
    <div
      className={`inline-flex items-center h-11 gap-0 border-1.5 rounded-full px-3 focus-within:border-brand/60 transition time-field ${
        invalid ? "border-brand" : "border-cream/15 bg-cream/5"
      }`}
    >
      <input
        inputMode="numeric"
        maxLength={2}
        placeholder="00"
        value={hh}
        aria-label="Hora en formato 24hs"
        className={segmentClass}
        {...segmentHandlers("hh", 23)}
      />
      <span className="text-cream/40 font-bold select-none">:</span>
      <input
        ref={mmRef}
        inputMode="numeric"
        maxLength={2}
        placeholder="00"
        value={mm}
        aria-label="Minutos"
        className={segmentClass}
        {...segmentHandlers("mm", 59)}
      />
    </div>
  );
}

export default function AdminPromocionFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [typeOpen, setTypeOpen] = useState(false);

  const { data: existingPromo, isLoading: loadingPromo, error: loadError, refetch } = usePromotion(id || "");
  const createPromotion = useCreatePromotion();
  const updatePromotion = useUpdatePromotion();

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
      productIds: [],
    },
  });

  const watched = watch();

  useEffect(() => {
    if (isEditing && existingPromo) {
      reset({
        name: existingPromo.name,
        type: existingPromo.type,
        description: existingPromo.description ?? "",
        validDays: existingPromo.validDays,
        startTime: existingPromo.startTime.slice(0, 5),
        endTime: existingPromo.endTime.slice(0, 5),
        imageUrl: existingPromo.imageUrl ?? "",
        isActive: existingPromo.isActive,
        productIds: existingPromo.products?.map((p) => p.id) ?? [],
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
      scrollToErrors();
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      alert("La imagen es muy pesada. Usá una de hasta 2MB.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setValue("imageUrl", String(reader.result), { shouldValidate: true });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  if (isEditing && loadingPromo) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-cream/10 rounded-xl w-56" />
          <div className="h-[420px] bg-cream/5 rounded-20" />
        </div>
      </div>
    );
  }

  if (isEditing && loadError) {
    return (
      <div className="max-w-6xl mx-auto">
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

  const inputClass = (field: keyof PromotionFormData) =>
    `w-full h-11 bg-cream/5 border-1.5 rounded-full px-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/60 ${
      errors[field] ? "border-brand" : "border-cream/15"
    }`;

  const previewName = watched.name.trim() || "Nombre de tu promoción";

  return (
    <div className="max-w-6xl mx-auto">
      <Link
        to="/admin/promociones"
        className="inline-flex items-center gap-2 text-sm text-cream/60 hover:text-cream mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver a promociones
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
        <div className="lg:sticky lg:top-6 space-y-4">
          <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 p-5">
            <div className="text-xs font-bold text-cream/50 uppercase tracking-wider mb-4">
              Vista previa
            </div>
            <PromotionCard
              name={previewName}
              type={watched.type}
              description={watched.description}
              validDays={watched.validDays}
              startTime={watched.startTime}
              endTime={watched.endTime}
              imageUrl={watched.imageUrl}
              isActive={watched.isActive}
              productsCount={watched.productIds.length}
            />

            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm font-bold text-cream">Promoción activa</span>
              <AdminToggle
                checked={watched.isActive}
                onChange={() => setValue("isActive", !watched.isActive, { shouldValidate: true })}
                label="Promoción activa"
              />
            </div>

            <div className="mt-4">
              <span className="block text-xs font-bold text-cream/60 uppercase tracking-wider mb-2">
                Imagen de la promoción
              </span>
              <label className="flex h-11 items-center justify-center gap-2 rounded-full border-1.5 border-dashed border-cream/20 text-cream/50 text-sm font-bold hover:border-brand/50 hover:text-cream transition cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                Subir imagen
                <input type="file" accept="image/*" className="sr-only" onChange={handleFile} />
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  placeholder="o pegá una URL..."
                  value={watched.imageUrl ?? ""}
                  onChange={(e) => setValue("imageUrl", e.target.value, { shouldValidate: true })}
                  className="w-full h-10 bg-cream/5 border-1.5 border-cream/15 rounded-full px-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/60"
                />
                {watched.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setValue("imageUrl", "", { shouldValidate: true })}
                    className="w-10 h-10 shrink-0 rounded-full border-1.5 border-cream/15 text-cream/50 hover:text-red-400 hover:border-red-400/40 transition grid place-items-center cursor-pointer"
                    title="Quitar imagen"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {errors.imageUrl && (
                <span className="block text-12 text-brand font-bold mt-1">
                  {errors.imageUrl.message as string}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
          <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
            <span className="font-display font-bold text-xl uppercase tracking-wider">
              {isEditing ? "Editar promoción" : "Nueva promoción"}
            </span>
          </div>

          <form className="p-6 grid gap-6" onSubmit={handleSubmit(onSubmit)} noValidate>
            {serverError && (
              <div className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
                {serverError}
              </div>
            )}

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-cream/60">NOMBRE DE LA PROMOCIÓN *</span>
              <input
                type="text"
                placeholder="Ej: 2x1 en Doble Chegusan"
                {...register("name")}
                className={inputClass("name")}
              />
              {errors.name && (
                <span className="text-12 text-brand font-bold">{errors.name.message as string}</span>
              )}
            </label>

            <div className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-cream/60">TIPO *</span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setTypeOpen((o) => !o)}
                  className="w-full h-11 bg-cream/5 border-1.5 border-cream/15 rounded-full pl-4 pr-3 flex items-center justify-between outline-none focus:border-brand/60 cursor-pointer"
                >
                  <PromotionBadge type={watched.type} />
                  <ChevronDown className={`w-4 h-4 text-cream/50 transition-transform ${typeOpen ? "rotate-180" : ""}`} />
                </button>
                {typeOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setTypeOpen(false)} />
                    <div
                      role="listbox"
                      className="absolute z-50 mt-2 w-full bg-surface border border-cream/13 rounded-2xl p-2 shadow-2xl"
                    >
                      {PROMOTION_TYPES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          role="option"
                          aria-selected={t === watched.type}
                          onClick={() => {
                            setValue("type", t as PromotionType, { shouldValidate: true });
                            setTypeOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition cursor-pointer ${
                            t === watched.type ? "bg-cream/10" : "hover:bg-cream/5"
                          }`}
                        >
                          <PromotionBadge type={t} />
                          {t === watched.type && <Check className="w-4 h-4 text-brand" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              {errors.type && (
                <span className="text-12 text-brand font-bold">{errors.type.message as string}</span>
              )}
            </div>

            <div className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-cream/60">VALIDEZ (DÍAS) *</span>
              <DayPicker
                value={watched.validDays}
                onChange={(days) => setValue("validDays", days, { shouldValidate: true })}
              />
              {errors.validDays && (
                <span className="text-12 text-brand font-bold">{errors.validDays.message as string}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest text-cream/60">DESDE *</span>
                <TimeField
                  value={watched.startTime}
                  onChange={(v) => setValue("startTime", v)}
                  onBlurValue={(v) => setValue("startTime", v, { shouldValidate: true })}
                  invalid={!!errors.startTime}
                />
                {errors.startTime && (
                  <span className="text-12 text-brand font-bold">{errors.startTime.message as string}</span>
                )}
              </label>
              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest text-cream/60">HASTA *</span>
                <TimeField
                  value={watched.endTime}
                  onChange={(v) => setValue("endTime", v)}
                  onBlurValue={(v) => setValue("endTime", v, { shouldValidate: true })}
                  invalid={!!errors.endTime}
                />
                {errors.endTime && (
                  <span className="text-12 text-brand font-bold">{errors.endTime.message as string}</span>
                )}
              </label>
            </div>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-cream/60">DESCRIPCIÓN</span>
              <textarea
                placeholder="Contanos de qué trata la promo..."
                {...register("description")}
                className="w-full bg-cream/5 border-1.5 border-cream/15 rounded-2xl px-4 py-3 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/60 min-h-[90px] resize-none"
              />
            </label>

            <div>
              <ProductMultiSelect
                value={watched.productIds}
                onChange={(ids) => setValue("productIds", ids, { shouldValidate: true })}
              />
              {errors.productIds && (
                <span className="block text-12 text-brand font-bold mt-1">
                  {errors.productIds.message as string}
                </span>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Link
                to="/admin/promociones"
                className="flex-1 bg-white text-ink border-1.5 border-ink-light font-bold py-3 rounded-full hover:bg-zinc-200 transition text-center"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={isSubmitting || createPromotion.isPending || updatePromotion.isPending}
                className="flex-1 bg-brand text-white border-1.5 border-brand font-bold py-3 rounded-full hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting || createPromotion.isPending || updatePromotion.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Guardando...
                  </>
                ) : isEditing ? (
                  "Guardar cambios"
                ) : (
                  "Crear promoción"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}