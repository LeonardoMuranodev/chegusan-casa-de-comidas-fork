import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import ErrorState from "../../components/ui/ErrorState";
import { Input } from "../../components/ui/Input";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import { ApiError, getErrorMessage } from "../../services/api";
import {
  useAdminOrderStatuses,
  useCreateOrderStatusConfig,
  useOrderStatus,
  useUpdateOrderStatusConfig,
} from "../../services/orderStatuses";

import {
  orderStatusFormSchema,
  type OrderStatusFormData,
} from "../../schemas/adminOrderStatus.schemas";

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-bold text-white cursor-pointer">
          {label}
        </label>
        <p className="text-xs text-white/50">{hint}</p>
      </div>
      <InputToggle id={id} checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export default function AdminEstadoPedidoFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    data: existing,
    isLoading: loading,
    error: loadError,
    refetch,
  } = useOrderStatus(id || "");
  const { data: allStatuses } = useAdminOrderStatuses();
  const createStatus = useCreateOrderStatusConfig();
  const updateStatus = useUpdateOrderStatusConfig();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrderStatusFormData>({
    resolver: zodResolver(orderStatusFormSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      color: "",
      sortOrder: 0,
      isTerminal: false,
      isCancellation: false,
      countsAsSale: true,
      clientCancellable: false,
      isActive: true,
      transitions: [],
    },
  });

  const watched = watch();

  useEffect(() => {
    if (isEditing && existing) {
      reset({
        name: existing.name,
        color: existing.color ?? "",
        sortOrder: existing.sortOrder,
        isTerminal: existing.isTerminal,
        isCancellation: existing.isCancellation,
        countsAsSale: existing.countsAsSale,
        clientCancellable: existing.clientCancellable,
        isActive: existing.isActive,
        transitions: existing.transitions ?? [],
      });
    }
  }, [isEditing, existing, reset]);

  // Al crear, el orden propuesto continúa el último del catálogo cargado.
  useEffect(() => {
    if (isEditing || !allStatuses?.length || watched.name) return;
    const max = Math.max(...allStatuses.map((status) => status.sortOrder));
    setValue("sortOrder", max + 1, { shouldDirty: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, allStatuses]);

  const onSubmit = async (data: OrderStatusFormData) => {
    setServerError(null);
    try {
      const payload = {
        name: data.name,
        color: data.color ? data.color : null,
        sortOrder: data.sortOrder,
        isTerminal: data.isTerminal,
        isCancellation: data.isCancellation,
        countsAsSale: data.countsAsSale,
        clientCancellable: data.clientCancellable,
        isActive: data.isActive,
        transitions: data.transitions,
      };
      if (isEditing && id) await updateStatus.mutateAsync({ id, ...payload });
      else await createStatus.mutateAsync(payload);
      navigate("/admin/estados-pedidos");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: unknown) => {
            const i = issue as { field?: string; message?: string };
            setError((i.field as keyof OrderStatusFormData) || "name", {
              type: "server",
              message: i.message,
            });
          });
          setServerError("Revisá los campos marcados en rojo.");
        } else setServerError(err.message);
      } else setServerError(getErrorMessage(err));
    }
  };

  const toggleTransition = (name: string) => {
    const current = watched.transitions ?? [];
    setValue(
      "transitions",
      current.includes(name)
        ? current.filter((target) => target !== name)
        : [...current, name],
      { shouldValidate: true },
    );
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
          title="No pudimos cargar el estado"
          error={loadError}
          onRetry={() => refetch()}
        />
      </div>
    );

  // Los candidatos a destino son todos los estados del catálogo menos el propio.
  const candidates = (allStatuses ?? []).filter(
    (status) => status.name !== watched.name,
  );
  const nameLocked = Boolean(isEditing && existing?.isSystem);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Estados de pedido", to: "/admin/estados-pedidos" },
          { label: isEditing ? "Editar estado" : "Nuevo estado" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title={isEditing ? "Editar estado" : "Nuevo estado"}
            subtitle="Definí cómo se llama, qué señales tiene y hacia qué estados puede pasar."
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
            placeholder="Ej: Retira en local"
            disabled={nameLocked}
            aria-describedby={nameLocked ? "name-locked-hint" : undefined}
            {...register("name")}
            error={errors.name?.message as string}
          />
          {nameLocked && (
            <p id="name-locked-hint" className="text-xs text-white/50 -mt-2">
              Es un estado del sistema: no se puede renombrar porque sus nombres
              se usan en pedidos e historiales existentes.
            </p>
          )}

          <div className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest text-white/70">
              Color
            </span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                aria-label="Selector de color"
                value={watched.color || "#000000"}
                onChange={(event) =>
                  setValue("color", event.target.value, {
                    shouldValidate: true,
                  })
                }
                className="w-11 h-11 rounded-xl border-1.5 border-white/20 bg-black cursor-pointer p-1"
              />
              <Input
                aria-label="Color hexadecimal"
                placeholder="#3B82F6"
                value={watched.color}
                onChange={(event) =>
                  setValue("color", event.target.value, {
                    shouldValidate: true,
                  })
                }
                className="flex-1"
                error={errors.color?.message as string}
              />
            </div>
            <p className="text-xs text-white/50">
              Opcional: si se omite, el estado usa la variante de badge por
              defecto.
            </p>
          </div>

          <Input
            label="Orden en el flujo"
            type="number"
            min={0}
            max={999}
            required
            placeholder="Ej: 8"
            {...register("sortOrder")}
            error={errors.sortOrder?.message as string}
          />

          <div className="grid gap-3">
            <span className="text-xs font-bold tracking-widest text-white/70">
              Señales del estado
            </span>
            <ToggleRow
              id="toggle-terminal"
              label="Estado terminal"
              hint="No tiene transiciones: el pedido no avanza más."
              checked={watched.isTerminal}
              onChange={() => setValue("isTerminal", !watched.isTerminal)}
            />
            <ToggleRow
              id="toggle-cancelacion"
              label="Es una cancelación"
              hint="Corta el flujo en el timeline y no cuenta como venta."
              checked={watched.isCancellation}
              onChange={() =>
                setValue("isCancellation", !watched.isCancellation)
              }
            />
            <ToggleRow
              id="toggle-venta"
              label="Cuenta como venta"
              hint="Entra en los reportes de ingresos y unidades vendidas."
              checked={watched.countsAsSale}
              onChange={() => setValue("countsAsSale", !watched.countsAsSale)}
            />
            <ToggleRow
              id="toggle-cancelable"
              label="Cancela el cliente"
              hint="El cliente puede cancelar un pedido en este estado."
              checked={watched.clientCancellable}
              onChange={() =>
                setValue("clientCancellable", !watched.clientCancellable)
              }
            />
            <ToggleRow
              id="toggle-activo"
              label="Estado activo"
              hint="Se ofrece en el flujo y en los filtros de pedidos."
              checked={watched.isActive}
              onChange={() => setValue("isActive", !watched.isActive)}
            />
          </div>

          <div className="grid gap-2">
            <span className="text-xs font-bold tracking-widest text-white/70">
              Transiciones permitidas
            </span>
            <p className="text-xs text-white/50">
              ¿Hacia qué estados puede pasar un pedido desde este?
            </p>
            {candidates.length === 0 ? (
              <p className="text-xs text-white/50">Cargando estados…</p>
            ) : (
              candidates.map((status) => (
                <label
                  key={status.id}
                  className="flex items-center gap-3 bg-black border-1.5 border-white/20 rounded-full px-4 py-2.5 cursor-pointer hover:border-white/35 transition-colors"
                >
                  <input
                    type="checkbox"
                    className="accent-brand w-4 h-4 shrink-0"
                    aria-label={`Transición hacia ${status.name}`}
                    checked={(watched.transitions ?? []).includes(status.name)}
                    onChange={() => toggleTransition(status.name)}
                  />
                  <span
                    aria-hidden="true"
                    className="w-3 h-3 rounded-full shrink-0 border border-white/25"
                    style={
                      status.color
                        ? { backgroundColor: status.color }
                        : undefined
                    }
                  />
                  <span className="text-sm font-semibold text-white">
                    {status.name}
                  </span>
                  {!status.isActive && <Badge variant="gray">Inactivo</Badge>}
                </label>
              ))
            )}
            {errors.transitions && (
              <p className="text-xs text-brand font-semibold" role="alert">
                {errors.transitions.message as string}
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              to="/admin/estados-pedidos"
              variant="secondary"
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                createStatus.isPending ||
                updateStatus.isPending
              }
              variant="primary"
              className="flex-1"
            >
              {(isSubmitting ||
                createStatus.isPending ||
                updateStatus.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isEditing ? "Guardar cambios" : "Crear estado"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
