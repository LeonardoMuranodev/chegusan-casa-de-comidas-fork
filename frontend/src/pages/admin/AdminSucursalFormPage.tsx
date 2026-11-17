import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useParams } from "react-router-dom";
import {
  Check,
  Clock,
  Copy,
  Loader2,
  Plus,
  Trash2,
  Unlink,
  UserRound,
} from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import ErrorState from "../../components/ui/ErrorState";
import FieldError from "../../components/ui/FieldError";
import { Input } from "../../components/ui/Input";
import { InputTime } from "../../components/ui/InputTime";
import InputToggle from "../../components/ui/InputToggle";
import { InputSelect, type InputSelectOption } from "../../components/ui/InputSelect";
import Modal from "../../components/ui/Modal";
import SectionHeader from "../../components/ui/SectionHeader";
import AddressFields from "../../components/AddressFields";
import AddressMapField from "../../components/map/AddressMapField";
import { branchIconActive } from "../../components/map/leafletIcons";
import { ApiError, getErrorMessage } from "../../services/api";
import { useRoles, useUsers } from "../../services/admin";
import {
  useBranch,
  useBranches,
  useCreateBranch,
  useUpdateBranch,
} from "../../services/branches";
import { ROLES } from "../../utils/roles";

import {
  branchFormSchema,
  type BranchFormData,
} from "../../schemas/adminSucursal.schemas";

const WEEKDAYS = [
  { id: 1, name: "Lunes", short: "Lun" },
  { id: 2, name: "Martes", short: "Mar" },
  { id: 3, name: "Miércoles", short: "Mié" },
  { id: 4, name: "Jueves", short: "Jue" },
  { id: 5, name: "Viernes", short: "Vie" },
  { id: 6, name: "Sábado", short: "Sáb" },
  { id: 0, name: "Domingo", short: "Dom" },
];

type RegionalAdminOptionSource = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  branchId?: string | null;
};

const formatRegionalAdminLabel = (user: RegionalAdminOptionSource) =>
  `${`${user.first_name} ${user.last_name}`.trim()} (${user.email})`;

const UNLINK_CONFIRMATION_WORD = "desvincular";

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
  const { data: branchesData } = useBranches({ limit: 50 });
  const { data: roles } = useRoles();
  const regionalRoleId = roles?.find((role) => role.name === ROLES.REGIONAL_ADMIN)?.id;
  const {
    data: regionalUsersData,
    isLoading: loadingRegionalAdmins,
  } = useUsers({ roleId: regionalRoleId, isActive: true, limit: 100 });

  // Pestaña del día actualmente seleccionado para editar turnos (1 = Lunes)
  const [activeDayTab, setActiveDayTab] = useState<number>(1);
  // Estado para el modal de copiar horarios
  const [showCopyModal, setShowCopyModal] = useState<boolean>(false);
  const [copyTargetDays, setCopyTargetDays] = useState<number[]>([]);
  const [copySuccessMessage, setCopySuccessMessage] = useState<string | null>(null);
  const [showUnlinkModal, setShowUnlinkModal] = useState(false);
  const [unlinkText, setUnlinkText] = useState("");
  const [unlinkSuccessMessage, setUnlinkSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    getValues,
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
      regionalAdminId: null,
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
  const schedules = watched.schedules || [];

  const otherBranches = useMemo(
    () => (branchesData?.data ?? []).filter((branch) => branch.id !== id),
    [branchesData, id],
  );

  const branchNameById = useMemo(
    () =>
      new Map(
        (branchesData?.data ?? []).map((branch) => [branch.id, branch.name]),
      ),
    [branchesData],
  );

  const assignedBranchIdByRegionalAdminId = useMemo(
    () =>
      new Map(
        (branchesData?.data ?? [])
          .filter((branch) => branch.regionalAdminId)
          .map((branch) => [branch.regionalAdminId as string, branch.id]),
      ),
    [branchesData],
  );

  const regionalAdminOptions = useMemo<InputSelectOption[]>(() => {
    const byId = new Map<string, InputSelectOption>();
    const current = existing?.regionalAdmin;
    if (current) {
      byId.set(current.id, {
        value: current.id,
        label: formatRegionalAdminLabel(current),
      });
    }

    const labelFor = (
      user: RegionalAdminOptionSource,
      assignedBranchId?: string | null,
    ) => {
      const label = formatRegionalAdminLabel(user);
      if (!assignedBranchId || assignedBranchId === id) return label;
      const branchName = branchNameById.get(assignedBranchId);
      return `${label} (ya asignado${branchName ? ` a ${branchName}` : ""})`;
    };

    for (const user of regionalUsersData?.data ?? []) {
      if (user.role?.name !== ROLES.REGIONAL_ADMIN) continue;
      if (!user.isActive) continue;
      if (!byId.has(user.id)) {
        byId.set(user.id, {
          value: user.id,
          label: labelFor(
            user,
            assignedBranchIdByRegionalAdminId.get(user.id) ?? user.branchId,
          ),
        });
      }
    }

    const emptyLabel = loadingRegionalAdmins
      ? "Cargando administradores regionales…"
      : byId.size === 0
        ? "No hay administradores regionales activos"
        : "Sin asignar (usa administrador de respaldo)";

    return [
      { value: "", label: emptyLabel },
      ...[...byId.values()].sort((a, b) => a.label.localeCompare(b.label)),
    ];
  }, [
    assignedBranchIdByRegionalAdminId,
    branchNameById,
    existing?.regionalAdmin,
    id,
    loadingRegionalAdmins,
    regionalUsersData,
  ]);

  const assignedRegionalAdminId = existing?.regionalAdminId ?? null;
  const hasAssignedRegionalAdmin = Boolean(assignedRegionalAdminId);
  const assignedRegionalAdminLabel = existing?.regionalAdmin
    ? formatRegionalAdminLabel(existing.regionalAdmin)
    : regionalAdminOptions.find(
        (option) => option.value === assignedRegionalAdminId,
      )?.label ?? "el administrador regional asignado";
  const unlinkTextMatches =
    unlinkText.trim() === UNLINK_CONFIRMATION_WORD;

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
        latitude: existing.latitude ?? null,
        longitude: existing.longitude ?? null,
        isActive: existing.isActive,
        regionalAdminId: existing.regionalAdminId ?? null,
        schedules: (existing.schedules ?? []).map((s) => ({
          dayOfWeek: s.dayOfWeek,
          openingTime: s.openingTime.slice(0, 5),
          closingTime: s.closingTime.slice(0, 5),
        })),
      });
    }
  }, [isEditing, existing, reset]);

  // Turnos del día seleccionado
  const activeDayShifts = useMemo(() => {
    return schedules
      .map((s, index) => ({ ...s, originalIndex: index }))
      .filter((s) => s.dayOfWeek === activeDayTab);
  }, [schedules, activeDayTab]);

  const isOpenActiveDay = activeDayShifts.length > 0;

  // Alternar apertura del día actual
  const handleToggleActiveDay = () => {
    if (isOpenActiveDay) {
      // Quitar todos los turnos de este día
      const updated = schedules.filter((s) => s.dayOfWeek !== activeDayTab);
      setValue("schedules", updated, { shouldValidate: true });
    } else {
      // Agregar turno inicial por defecto
      const updated = [
        ...schedules,
        { dayOfWeek: activeDayTab, openingTime: "10:00", closingTime: "23:00" },
      ];
      setValue("schedules", updated, { shouldValidate: true });
    }
  };

  // Modificar turno
  const handleUpdateShift = (
    originalIndex: number,
    field: "openingTime" | "closingTime",
    value: string,
  ) => {
    const updated = [...schedules];
    updated[originalIndex] = {
      ...updated[originalIndex],
      [field]: value,
    };
    setValue("schedules", updated, { shouldValidate: true });
  };

  // Agregar turno al día actual
  const handleAddShift = () => {
    const dayShifts = schedules.filter((s) => s.dayOfWeek === activeDayTab);
    let defaultOpen = "14:00";
    let defaultClose = "20:00";

    if (dayShifts.length > 0) {
      const lastClose = dayShifts[dayShifts.length - 1].closingTime;
      const [h, m] = lastClose.split(":").map(Number);
      const nextH = Math.min(23, h + 1);
      defaultOpen = `${String(nextH).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      defaultClose = `${String(Math.min(23, nextH + 4)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    const updated = [
      ...schedules,
      {
        dayOfWeek: activeDayTab,
        openingTime: defaultOpen,
        closingTime: defaultClose,
      },
    ];
    setValue("schedules", updated, { shouldValidate: true });
  };

  // Eliminar un turno específico
  const handleRemoveShift = (originalIndex: number) => {
    const updated = schedules.filter((_, idx) => idx !== originalIndex);
    setValue("schedules", updated, { shouldValidate: true });
  };

  // Copiar horarios del día activo a los días seleccionados
  const handleApplyCopy = () => {
    if (copyTargetDays.length === 0) return;
    const sourceShifts = schedules.filter((s) => s.dayOfWeek === activeDayTab);

    // Filtrar los días de destino para reemplazarlos
    const updated = schedules.filter((s) => !copyTargetDays.includes(s.dayOfWeek));

    // Si el día fuente está abierto, clonar sus turnos a cada día de destino
    if (sourceShifts.length > 0) {
      for (const targetDay of copyTargetDays) {
        for (const shift of sourceShifts) {
          updated.push({
            dayOfWeek: targetDay,
            openingTime: shift.openingTime,
            closingTime: shift.closingTime,
          });
        }
      }
    }

    setValue("schedules", updated, { shouldValidate: true });
    setShowCopyModal(false);
    setCopyTargetDays([]);
    setCopySuccessMessage("¡Horarios copiados exitosamente!");
    setTimeout(() => setCopySuccessMessage(null), 3000);
  };

  const handleConfirmUnlink = async () => {
    if (!id || !assignedRegionalAdminId || !unlinkTextMatches) return;

    setServerError(null);
    const currentValues = getValues();
    try {
      await updateBranch.mutateAsync({ id, regionalAdminId: null });
      setValue("regionalAdminId", null, {
        shouldDirty: true,
        shouldValidate: true,
      });
      await refetch();
      reset({ ...currentValues, regionalAdminId: null });
      setUnlinkSuccessMessage(
        "Administrador regional desvinculado. Ya podés elegir otro.",
      );
      setTimeout(() => setUnlinkSuccessMessage(null), 3000);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setShowUnlinkModal(false);
      setUnlinkText("");
    }
  };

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
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        isActive: data.isActive,
        regionalAdminId: data.regionalAdminId ?? null,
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

  const activeDayObj = WEEKDAYS.find((w) => w.id === activeDayTab) || WEEKDAYS[0];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Admin", to: "/admin" },
          { label: "Sucursales", to: "/admin/sucursales" },
          {
            label: isEditing
              ? existing?.name || "Editar sucursal"
              : "Nueva sucursal",
          },
        ]}
      />

      <SectionHeader
        title={isEditing ? `Editar: ${existing?.name}` : "Nueva sucursal"}
        subtitle="Configurá los datos de la sucursal, su ubicación en el mapa y sus horarios de atención por día."
      />

      <div className="bg-surface rounded-20 p-6 md:p-8 border border-white/10 shadow-card">
        {serverError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm"
          >
            {serverError}
          </div>
        )}

        {copySuccessMessage && (
          <div
            role="status"
            className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            {copySuccessMessage}
          </div>
        )}

        {unlinkSuccessMessage && (
          <div
            role="status"
            className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            {unlinkSuccessMessage}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-4">
            <Input
              label="Nombre de la sucursal *"
              placeholder="Ej. Sucursal Caballito"
              {...register("name")}
              error={errors.name?.message}
            />

            <AddressFields
              register={register}
              errors={errors}
              showApartmentAndInstructions={false}
            />

            <AddressMapField
              setValue={setValue}
              watch={watch}
              branches={otherBranches}
              valueIcon={branchIconActive}
            />

            <Input
              label="Teléfono de contacto *"
              placeholder="11-2345-6789"
              {...register("phone")}
              error={errors.phone?.message}
            />

            {hasAssignedRegionalAdmin ? (
              <div className="rounded-2xl border border-white/15 bg-black/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <UserRound className="w-4 h-4 text-brand" aria-hidden="true" />
                    <span className="text-xs font-bold tracking-widest text-white/70">
                      Administrador regional asignado
                    </span>
                    <Badge variant="primary">Asignado</Badge>
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => setShowUnlinkModal(true)}
                  >
                    <Unlink className="w-4 h-4" aria-hidden="true" />
                    Desvincular
                  </Button>
                </div>
                <p className="text-sm font-bold text-white">
                  {assignedRegionalAdminLabel}
                </p>
                <p className="text-xs text-white/50">
                  Para asignar otro administrador, primero desvinculá al actual.
                </p>
              </div>
            ) : (
              <div className="grid gap-1.5">
                <InputSelect
                  label="Administrador regional"
                  value={watched.regionalAdminId ?? ""}
                  onChange={(value) =>
                    setValue("regionalAdminId", value || null, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  options={regionalAdminOptions}
                  placeholder="Seleccionar administrador regional"
                  error={errors.regionalAdminId?.message as string}
                />
                <p className="text-xs text-white/50">
                  Si no asignás uno, la sucursal usa el administrador de respaldo.
                </p>
              </div>
            )}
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

          {/* BLOQUE SEMANAL INTEGRADO DE HORARIOS */}
          <div className="rounded-2xl border border-white/15 bg-black/40 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-brand" />
                  Horarios de Atención Semanales
                </span>
                <p className="text-xs text-white/60 mt-0.5">
                  Configurá uno o más turnos por día. Podés dejar horas de descanso o siesta.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCopyTargetDays(
                    WEEKDAYS.filter((w) => w.id !== activeDayTab).map((w) => w.id),
                  );
                  setShowCopyModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white/90 border border-white/10 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Copy className="w-3.5 h-3.5 text-brand" />
                Copiar a otros días...
              </button>
            </div>

            {/* Barra de Pills Semanales (Lun a Dom) */}
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const dayCount = schedules.filter((s) => s.dayOfWeek === day.id).length;
                const isActive = activeDayTab === day.id;

                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => setActiveDayTab(day.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                      isActive
                        ? "bg-brand/20 text-brand border-brand ring-1 ring-brand"
                        : dayCount > 0
                          ? "bg-white/5 text-white border-white/20 hover:border-white/40"
                          : "bg-black/50 text-white/40 border-white/10 hover:border-white/25"
                    }`}
                  >
                    <span>{day.short}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        dayCount > 0
                          ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]"
                          : "bg-white/20"
                      }`}
                      title={dayCount > 0 ? `${dayCount} turno(s)` : "Cerrado"}
                    />
                  </button>
                );
              })}
            </div>

            {/* Editor del día activo */}
            <div className="bg-black/60 border border-white/10 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">
                  Día: <span className="text-brand font-bold">{activeDayObj.name}</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/60">
                    {isOpenActiveDay ? "Abre este día" : "Cerrado todo el día"}
                  </span>
                  <InputToggle
                    id={`toggle-day-${activeDayTab}`}
                    checked={isOpenActiveDay}
                    onChange={handleToggleActiveDay}
                    label={`Abrir ${activeDayObj.name}`}
                  />
                </div>
              </div>

              {isOpenActiveDay ? (
                <div className="space-y-3 pt-2 border-t border-white/10">
                  {activeDayShifts.map((shift, idx) => (
                    <div
                      key={shift.originalIndex}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-white/5 p-3 rounded-lg border border-white/10"
                    >
                      <span className="text-xs font-bold text-white/70 min-w-16">
                        Turno {idx + 1}
                      </span>
                      <div className="grid grid-cols-2 gap-3 flex-1 w-full sm:w-auto">
                        <InputTime
                          label="Desde"
                          required
                          value={shift.openingTime}
                          onChange={(val) =>
                            handleUpdateShift(shift.originalIndex, "openingTime", val)
                          }
                        />
                        <InputTime
                          label="Hasta"
                          required
                          value={shift.closingTime}
                          onChange={(val) =>
                            handleUpdateShift(shift.originalIndex, "closingTime", val)
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveShift(shift.originalIndex)}
                        title="Eliminar este turno"
                        className="p-2 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer self-end sm:self-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddShift}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-brand bg-brand/10 hover:bg-brand/20 border border-brand/30 transition-colors cursor-pointer mt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar otro turno / intervalo
                  </button>
                </div>
              ) : (
                <div className="py-4 text-center text-xs text-white/40 border-t border-white/10">
                  La sucursal permanecerá cerrada durante todo el día {activeDayObj.name}.
                </div>
              )}
            </div>

            <FieldError message={errors.schedules?.message} />
          </div>

          <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
            <label
              htmlFor="toggle-sucursal"
              className="text-sm font-bold text-white cursor-pointer"
            >
              Sucursal activa en el sistema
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

      {/* Modal para copiar horarios */}
      {showCopyModal && (
        <Modal
          title={`Copiar horarios de ${activeDayObj.name}`}
          message={`Seleccioná a qué días querés replicar la configuración de turnos de ${activeDayObj.name}:`}
          onClose={() => setShowCopyModal(false)}
          actions={[
            {
              label: "Cancelar",
              variant: "secondary",
              onClick: () => setShowCopyModal(false),
            },
            {
              label: "Aplicar copia",
              onClick: handleApplyCopy,
              disabled: copyTargetDays.length === 0,
            },
          ]}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-autofocus
                onClick={() => setCopyTargetDays([1, 2, 3, 4, 5].filter((d) => d !== activeDayTab))}
                className="px-2.5 py-1 rounded-full text-2xs font-semibold bg-white/10 hover:bg-white/15 text-white/80 border border-white/15 cursor-pointer"
              >
                Lunes a Viernes
              </button>
              <button
                type="button"
                onClick={() => setCopyTargetDays([6, 0].filter((d) => d !== activeDayTab))}
                className="px-2.5 py-1 rounded-full text-2xs font-semibold bg-white/10 hover:bg-white/15 text-white/80 border border-white/15 cursor-pointer"
              >
                Fines de semana
              </button>
              <button
                type="button"
                onClick={() => setCopyTargetDays(WEEKDAYS.filter((w) => w.id !== activeDayTab).map((w) => w.id))}
                className="px-2.5 py-1 rounded-full text-2xs font-semibold bg-white/10 hover:bg-white/15 text-white/80 border border-white/15 cursor-pointer"
              >
                Toda la semana
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto scroll-area">
              {WEEKDAYS.filter((w) => w.id !== activeDayTab).map((w) => {
                const checked = copyTargetDays.includes(w.id);
                return (
                  <label
                    key={w.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/10 hover:border-white/20 cursor-pointer"
                  >
                    <span className="text-xs text-white font-medium">{w.name}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setCopyTargetDays([...copyTargetDays, w.id]);
                        } else {
                          setCopyTargetDays(copyTargetDays.filter((d) => d !== w.id));
                        }
                      }}
                      className="rounded border-white/20 bg-black text-brand focus:ring-brand"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </Modal>
      )}

      {showUnlinkModal && (
        <ConfirmDialog
          tone="danger"
          title="Desvincular administrador regional"
          message={`¿Desvincular a ${assignedRegionalAdminLabel} de esta sucursal? Podrás asignarlo a otra sucursal después.`}
          confirmLabel="Desvincular"
          cancelLabel="Cancelar"
          confirmDisabled={!unlinkTextMatches}
          busy={updateBranch.isPending}
          busyLabel="Desvinculando..."
          onCancel={() => {
            setShowUnlinkModal(false);
            setUnlinkText("");
          }}
          onConfirm={handleConfirmUnlink}
        >
          <Input
            label={`Escribí "${UNLINK_CONFIRMATION_WORD}" para confirmar`}
            value={unlinkText}
            onChange={(event) => setUnlinkText(event.target.value)}
            data-autofocus
            autoComplete="off"
            placeholder={UNLINK_CONFIRMATION_WORD}
            error={
              unlinkText.length > 0 && !unlinkTextMatches
                ? `Escribí exactamente "${UNLINK_CONFIRMATION_WORD}"`
                : undefined
            }
          />
        </ConfirmDialog>
      )}
    </div>
  );
}
