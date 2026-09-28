import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import DayPicker from "../../components/admin/DayPicker";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import ErrorState from "../../components/ui/ErrorState";
import FieldError from "../../components/ui/FieldError";
import { Input } from "../../components/ui/Input";
import { InputTime } from "../../components/ui/InputTime";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import AddressFields from "../../components/AddressFields";
import { ApiError, getErrorMessage } from "../../services/api";
import {
  useBranch,
  useCreateBranch,
  useUpdateBranch,
} from "../../services/branches";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const branchFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(120, "Máximo 120 caracteres"),
  street: z
    .string()
    .trim()
    .min(3, "Mínimo 3 caracteres")
    .max(150, "Máximo 150 caracteres"),
  number: z
    .string()
    .trim()
    .min(1, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  city: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(100, "Máximo 100 caracteres"),
  postalCode: z
    .string()
    .trim()
    .min(3, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{6,30}$/, "Teléfono 6-30 (números, +, -, espacio)"),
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

  const {
    data: existing,
    isLoading: loading,
    error: loadError,
    refetch,
  } = useBranch(id || "");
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
      street: "",
      number: "",
      city: "",
      postalCode: "",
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
        street: existing.street || "",
        number: existing.number || "",
        city: existing.city || "",
        postalCode: existing.postalCode || "",
        phone: existing.phone ?? "",
        imageUrl: existing.imageUrl ?? "",
        isActive: existing.isActive,
        schedules: existing.schedules ?? [],
      });
      if (existing.schedules?.length) {
        setSelectedDays(existing.schedules.map((schedule) => schedule.dayOfWeek));
        setOpeningTime(existing.schedules[0].openingTime.slice(0, 5));
        setClosingTime(existing.schedules[0].closingTime.slice(0, 5));
      }
    }
  }, [isEditing, existing, reset]);

  // Sincroniza schedules con DayPicker + horarios
  useEffect(() => {
    const schedules = selectedDays.map((day) => ({
      dayOfWeek: day,
      openingTime,
      closingTime,
    }));
    setValue("schedules", schedules as unknown as BranchFormData["schedules"], {
      shouldValidate: true,
    });
  }, [selectedDays, openingTime, closingTime, setValue]);

  const onSubmit = async (data: BranchFormData) => {
    setServerError(null);
    try {
      const payload = {
        name: data.name,
        street: data.street,
        number: data.number,
        city: data.city,
        postalCode: data.postalCode,
        phone: data.phone,
        imageUrl: data.imageUrl,
        isActive: data.isActive,
        schedules: data.schedules,
      };
      if (isEditing && id) await updateBranch.mutateAsync({ id, ...payload });
      else
        await createBranch.mutateAsync(
          payload as unknown as Parameters<typeof createBranch.mutateAsync>[0],
        );
      navigate("/admin/sucursales");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            const target = String(i.field || "name");
            setError(target as keyof BranchFormData, {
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
          title="No pudimos cargar la sucursal"
          error={loadError}
          onRetry={() => refetch()}
        />
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Sucursales", to: "/admin/sucursales" },
          { label: isEditing ? "Editar sucursal" : "Nueva sucursal" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title={isEditing ? "Editar sucursal" : "Nueva sucursal"}
            subtitle="La ubicación se calcula automáticamente desde la dirección."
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
              label="Nombre"
              required
              placeholder="Casa Central"
              {...register("name")}
              error={errors.name?.message as string}
            />

            <Input
              label="Teléfono"
              required
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="1140000000"
              {...register("phone")}
              error={errors.phone?.message as string}
            />
          </div>

          <AddressFields register={register} errors={errors} showApartmentAndInstructions={false} />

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
                alt="Vista previa de la imagen de la sucursal"
                className="w-full h-40 object-cover rounded-2xl border border-white/15"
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
          </div>

          <div className="grid gap-3">
            <span className="text-xs font-bold tracking-widest text-white/70">
              Horarios *
            </span>
            <DayPicker value={selectedDays} onChange={setSelectedDays} />
            <FieldError message={errors.schedules?.message} />
            <div className="grid grid-cols-2 gap-4 items-start">
              <InputTime
                label="Apertura"
                required
                value={openingTime}
                onChange={setOpeningTime}
              />
              <InputTime
                label="Cierre"
                required
                value={closingTime}
                onChange={setClosingTime}
              />
            </div>
          </div>

          <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
            <label
              htmlFor="toggle-sucursal"
              className="text-sm font-bold text-white cursor-pointer"
            >
              Sucursal activa
            </label>
            <InputToggle
              id="toggle-sucursal"
              checked={watched.isActive}
              onChange={() => setValue("isActive", !watched.isActive)}
              label="Sucursal activa"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              to="/admin/sucursales"
              variant="secondary"
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={
                isSubmitting || createBranch.isPending || updateBranch.isPending
              }
              className="flex-1"
            >
              {(isSubmitting ||
                createBranch.isPending ||
                updateBranch.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isEditing ? "Guardar cambios" : "Crear sucursal"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}


