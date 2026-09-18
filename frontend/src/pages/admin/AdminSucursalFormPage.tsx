import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useBranch, useCreateBranch, useUpdateBranch } from "../../services/branches";
import { ApiError, getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import AdminToggle from "../../components/admin/AdminToggle";
import DayPicker from "../../components/admin/DayPicker";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const branchFormSchema = z.object({
  name: z.string().trim().min(2, "Mínimo 2 caracteres").max(120, "Máximo 120 caracteres"),
  addressText: z.string().trim().min(5, "Mínimo 5 caracteres").max(255, "Máximo 255 caracteres"),
  phone: z.string().trim().regex(/^[0-9+\s-]{6,30}$/, "Teléfono 6-30 (números, +, -, espacio)"),
  imageUrl: z.string().trim().url("URL inválida").max(500, "Máximo 500"),
  isActive: z.boolean(),
  schedules: z
    .array(
      z.object({
        dayOfWeek: z.number().min(0).max(6),
        openingTime: z.string().regex(TIME_REGEX, "Formato HH:mm"),
        closingTime: z.string().regex(TIME_REGEX, "Formato HH:mm"),
      }),
    )
    .min(1, "Seleccioná al menos un día con horario"),
});

type BranchFormData = z.infer<typeof branchFormSchema>;

export default function AdminSucursalFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: existing, isLoading: loading, error: loadError, refetch } = useBranch(id || "");
  const createBranch = useCreateBranch();
  const updateBranch = useUpdateBranch();

  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [openingTime, setOpeningTime] = useState("10:00");
  const [closingTime, setClosingTime] = useState("23:00");

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BranchFormData>({
    resolver: zodResolver(branchFormSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      addressText: "",
      phone: "",
      imageUrl: "",
      isActive: true,
      schedules: [
        { dayOfWeek: 1, openingTime: "10:00", closingTime: "23:00" },
        { dayOfWeek: 2, openingTime: "10:00", closingTime: "23:00" },
        { dayOfWeek: 3, openingTime: "10:00", closingTime: "23:00" },
        { dayOfWeek: 4, openingTime: "10:00", closingTime: "23:00" },
        { dayOfWeek: 5, openingTime: "10:00", closingTime: "23:00" },
      ],
    },
  });

  const watched = watch();

  useEffect(() => {
    if (isEditing && existing) {
      reset({
        name: existing.name,
        addressText: existing.addressText,
        phone: existing.phone ?? "",
        imageUrl: existing.imageUrl ?? "",
        isActive: existing.isActive,
        schedules: existing.schedules ?? [],
      });
      if (existing.schedules?.length) {
        setSelectedDays(existing.schedules.map((s) => s.dayOfWeek));
        setOpeningTime(existing.schedules[0].openingTime.slice(0, 5));
        setClosingTime(existing.schedules[0].closingTime.slice(0, 5));
      }
    }
  }, [isEditing, existing, reset]);

  // Sincroniza schedules con DayPicker + horarios
  useEffect(() => {
    const schedules = selectedDays.map((d) => ({ dayOfWeek: d, openingTime, closingTime }));
    setValue("schedules", schedules as unknown as BranchFormData["schedules"], { shouldValidate: true });
  }, [selectedDays, openingTime, closingTime, setValue]);

  const onSubmit = async (data: BranchFormData) => {
    setServerError(null);
    try {
      const payload = {
        name: data.name,
        addressText: data.addressText,
        phone: data.phone,
        imageUrl: data.imageUrl,
        isActive: data.isActive,
        schedules: data.schedules,
      };
      if (isEditing && id) await updateBranch.mutateAsync({ id, ...payload });
      else await createBranch.mutateAsync(payload as unknown as Parameters<typeof createBranch.mutateAsync>[0]);
      navigate("/admin/sucursales");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            const target = String(i.field || "name");
            setError(target as keyof BranchFormData, { type: "server", message: i.message });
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
        <ErrorState title="No pudimos cargar la sucursal" error={loadError} onRetry={() => refetch()} />
      </div>
    );

  const inputClass = (field: keyof BranchFormData) =>
    `w-full h-11 bg-cream/5 border-1.5 rounded-full px-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/60 ${
      errors[field] ? "border-brand" : "border-cream/15"
    }`;

  return (
    <div className="max-w-3xl mx-auto">
      <Link to="/admin/sucursales" className="inline-flex items-center gap-2 text-sm text-cream/60 hover:text-cream mb-6 transition">
        <ArrowLeft className="w-4 h-4" />
        Volver a sucursales
      </Link>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <span className="font-display font-bold text-xl uppercase tracking-wider">
            {isEditing ? "Editar sucursal" : "Nueva sucursal"}
          </span>
          <p className="text-xs text-cream/50 mt-1">La ubicación se calcula automáticamente desde la dirección.</p>
        </div>

        <form className="p-6 grid gap-6" onSubmit={handleSubmit(onSubmit)} noValidate>
          {serverError && (
            <div className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest text-cream/60">NOMBRE *</span>
            <input type="text" placeholder="Casa Central" {...register("name")} className={inputClass("name")} />
            {errors.name && <span className="text-12 text-brand font-bold">{errors.name.message as string}</span>}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest text-cream/60">DIRECCIÓN *</span>
            <input type="text" placeholder="Av. Corrientes 1234, CABA" {...register("addressText")} className={inputClass("addressText")} />
            {errors.addressText && <span className="text-12 text-brand font-bold">{errors.addressText.message as string}</span>}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest text-cream/60">TELÉFONO *</span>
            <input type="text" placeholder="1140000000" {...register("phone")} className={inputClass("phone")} />
            {errors.phone && <span className="text-12 text-brand font-bold">{errors.phone.message as string}</span>}
          </label>

          <div className="grid gap-3">
            <span className="text-xs font-bold tracking-widest text-cream/60">IMAGEN URL *</span>
            {watched.imageUrl && (
              <img src={watched.imageUrl} alt="Preview" className="w-full h-40 object-cover rounded-2xl border border-cream/15" />
            )}
            <input
              type="text"
              placeholder="https://images.unsplash.com/..."
              value={watched.imageUrl ?? ""}
              onChange={(e) => setValue("imageUrl", e.target.value, { shouldValidate: true })}
              className={inputClass("imageUrl")}
            />
            {errors.imageUrl && <span className="text-12 text-brand font-bold">{errors.imageUrl.message as string}</span>}
            <p className="text-11 text-cream/40">Solo URL, no se permite subir archivo por ahora.</p>
          </div>

          <div className="flex items-center justify-between bg-cream/5 border border-cream/15 rounded-full px-4 py-3">
            <span className="text-sm font-bold text-cream">Sucursal activa</span>
            <AdminToggle checked={watched.isActive} onChange={() => setValue("isActive", !watched.isActive)} label="Activa" />
          </div>

          <div className="grid gap-3">
            <span className="text-xs font-bold tracking-widest text-cream/60">HORARIOS *</span>
            <DayPicker value={selectedDays} onChange={setSelectedDays} />
            {errors.schedules && <span className="text-12 text-brand font-bold">{errors.schedules.message as string}</span>}
            <div className="grid grid-cols-2 gap-4">
              <label className="grid gap-1.5">
                <span className="text-xs font-bold text-cream/60">APERTURA *</span>
                <input
                  type="time"
                  value={openingTime}
                  onChange={(e) => setOpeningTime(e.target.value)}
                  className="h-11 bg-cream/5 border-1.5 border-cream/15 rounded-full px-4 text-sm text-cream outline-none focus:border-brand/60"
                />
              </label>
              <label className="grid gap-1.5">
                <span className="text-xs font-bold text-cream/60">CIERRE *</span>
                <input
                  type="time"
                  value={closingTime}
                  onChange={(e) => setClosingTime(e.target.value)}
                  className="h-11 bg-cream/5 border-1.5 border-cream/15 rounded-full px-4 text-sm text-cream outline-none focus:border-brand/60"
                />
              </label>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Link to="/admin/sucursales" className="flex-1 bg-white text-ink border-1.5 border-ink-light font-bold py-3 rounded-full hover:bg-zinc-200 transition text-center">
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || createBranch.isPending || updateBranch.isPending}
              className="flex-1 bg-brand text-white border-1.5 border-brand font-bold py-3 rounded-full hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {(isSubmitting || createBranch.isPending || updateBranch.isPending) && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditing ? "Guardar cambios" : "Crear sucursal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
