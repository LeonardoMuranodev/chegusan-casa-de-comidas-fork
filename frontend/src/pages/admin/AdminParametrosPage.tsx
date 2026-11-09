import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ShoppingBag,
  Truck,
  Tag,
  Cake,
  Save,
  Loader2,
  AlertTriangle,
  Info,
  CheckCircle2,
} from "lucide-react";
import SectionHeader from "../../components/ui/SectionHeader";
import Button from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { InputSelect } from "../../components/ui/InputSelect";
import InputToggle from "../../components/ui/InputToggle";
import ErrorState from "../../components/ui/ErrorState";
import Badge from "../../components/ui/Badge";
import { CURRENCY_SYMBOL } from "../../utils/format";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import { useAdminSettings, useUpdateSettings, AdminSettings } from "../../services/settings";

type TabKey = "checkout" | "logistics" | "promotions" | "birthday";

export default function AdminParametrosPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("checkout");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const { alert } = useModal();

  const { data: settings, isLoading, error, refetch } = useAdminSettings();
  const updateSettingsMutation = useUpdateSettings();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<AdminSettings>({
    values: settings ? {
      ...settings,
      freeDeliveryThreshold: settings.freeDeliveryThreshold ?? 0,
    } : undefined,
    defaultValues: {
      deliveryBaseCost: 1500,
      freeDeliveryThreshold: 25000,
      minOrderAmount: 5000,
      maxOrderAmount: 150000,
      maxItemsPerOrder: 25,
      maxCoverageKm: 10,
      basePrepTimeMinutes: 25,
      storePaused: false,
      storePausedMessage: "En este momento no estamos tomando pedidos.",
      promotionStrategy: "BEST_BENEFIT",
      maxOrderDiscountPercent: 50,
      birthdayDiscountEnabled: true,
      birthdayDiscountType: "percentage",
      birthdayDiscountValue: 20,
      birthdayValidityDays: 3,
    },
  });

  const formValues = watch();

  const onSubmit = async (formData: AdminSettings) => {
    try {
      setSaveSuccess(false);
      await updateSettingsMutation.mutateAsync({
        ...formData,
        deliveryBaseCost: Number(formData.deliveryBaseCost),
        freeDeliveryThreshold:
          formData.freeDeliveryThreshold && Number(formData.freeDeliveryThreshold) > 0
            ? Number(formData.freeDeliveryThreshold)
            : null,
        minOrderAmount: Number(formData.minOrderAmount),
        maxOrderAmount: Number(formData.maxOrderAmount),
        maxItemsPerOrder: Number(formData.maxItemsPerOrder),
        maxCoverageKm: Number(formData.maxCoverageKm),
        basePrepTimeMinutes: Number(formData.basePrepTimeMinutes),
        maxOrderDiscountPercent: Number(formData.maxOrderDiscountPercent),
        birthdayDiscountValue: Number(formData.birthdayDiscountValue),
        birthdayValidityDays: Number(formData.birthdayValidityDays),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      void alert({
        title: "Error al guardar parámetros",
        message: getErrorMessage(err),
      });
    }
  };

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "checkout", label: "Venta y Carrito", icon: ShoppingBag },
    { key: "logistics", label: "Logística y Cobertura", icon: Truck },
    { key: "promotions", label: "Reglas de Promociones", icon: Tag },
    { key: "birthday", label: "Beneficio de Cumpleaños", icon: Cake },
  ];

  if (isLoading) {
    return (
      <>
        <SectionHeader
          title="Parámetros del Sistema"
          subtitle="Configuración global de reglas de negocio, límites de compra y promociones."
        />
        <div className="bg-black/40 rounded-28 border-1.5 border-white/10 p-12 text-center text-cream/40">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-brand" />
          <p className="font-body text-sm">Cargando parámetros del sistema...</p>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SectionHeader
          title="Parámetros del Sistema"
          subtitle="Configuración global de reglas de negocio, límites de compra y promociones."
        />
        <ErrorState
          title="No se pudieron cargar los parámetros"
          error={error}
          onRetry={() => refetch()}
        />
      </>
    );
  }

  return (
    <>
      <SectionHeader
        level="h1"
        title="Parámetros del Sistema"
        subtitle="Configurá en caliente las reglas de negocio, envíos, promociones y fidelización."
        action={
          <div className="flex items-center gap-3">
            {saveSuccess && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan bg-cyan/10 border border-cyan/30 px-3 py-1.5 rounded-full animate-fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>Guardado con éxito</span>
              </div>
            )}
            <Button
              type="submit"
              form="parametros-form"
              variant="primary"
              size="md"
              disabled={isSubmitting || updateSettingsMutation.isPending}
              className="cursor-pointer"
            >
              {isSubmitting || updateSettingsMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Guardar cambios</span>
            </Button>
          </div>
        }
      />

      {/* Selector de sección de configuración */}
      <div className="flex flex-col sm:flex-row gap-3">
        <InputSelect
          value={activeTab}
          onChange={(value) => setActiveTab(value as TabKey)}
          options={tabs.map(({ key, label, icon: Icon }) => ({
            value: key,
            label,
            node: (
              <span className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </span>
            ),
          }))}
          aria-label="Sección de configuración"
          size="md"
          containerClassName="w-full sm:w-auto sm:min-w-[260px]"
        />
      </div>

      {/* Contenido según Tab */}
      <div className="bg-black/50 backdrop-blur-md rounded-28 border-1.5 border-white/10 p-6 md:p-8">
        <form id="parametros-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* TAB 1: Checkout & Venta */}
          {activeTab === "checkout" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/10 pb-4">
                <h2 className="font-display font-bold text-lg text-cream">Reglas de Venta y Carrito</h2>
                <p className="text-xs text-cream/50 mt-1 font-body">
                  Definí los límites financieros y de cantidades aplicados al momento del checkout.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                    Costo Base de Envío ({CURRENCY_SYMBOL})
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register("deliveryBaseCost", { valueAsNumber: true })}
                    placeholder="1500"
                  />
                  <p className="text-xs text-cream/40 mt-1.5">
                    Costo fijo cobrado en concepto de delivery si no aplica envío gratis.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                    Envío Gratis a partir de ({CURRENCY_SYMBOL})
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register("freeDeliveryThreshold", { valueAsNumber: true })}
                    placeholder="25000"
                  />
                  <p className="text-xs text-cream/40 mt-1.5">
                    Monto mínimo de compra para bonificar el envío (dejar en 0 para no bonificar nunca).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                    Monto Mínimo de Compra ({CURRENCY_SYMBOL})
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register("minOrderAmount", { valueAsNumber: true })}
                    placeholder="5000"
                  />
                  <p className="text-xs text-cream/40 mt-1.5">
                    El cliente no podrá avanzar al checkout si el subtotal es inferior a este monto.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                    Monto Máximo de Compra ({CURRENCY_SYMBOL})
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="1"
                    {...register("maxOrderAmount", { valueAsNumber: true })}
                    placeholder="150000"
                  />
                  <p className="text-xs text-cream/40 mt-1.5">
                    Tope de seguridad anti-fraude para compras individuales.
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                    Máximo de Ítems por Carrito
                  </label>
                  <Input
                    type="number"
                    step="1"
                    min="1"
                    max="500"
                    {...register("maxItemsPerOrder", { valueAsNumber: true })}
                    placeholder="25"
                  />
                  <p className="text-xs text-cream/40 mt-1.5">
                    Cantidad máxima de unidades totales permitidas en una sola orden para evitar saturación en cocina.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Logística y Cobertura */}
          {activeTab === "logistics" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/10 pb-4">
                <h2 className="font-display font-bold text-lg text-cream">Logística, Cobertura y Operación</h2>
                <p className="text-xs text-cream/50 mt-1 font-body">
                  Configurá el alcance geográfico del delivery y el control de operación de la tienda.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                    Radio Máximo de Cobertura (KM)
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0.5"
                    max="100"
                    {...register("maxCoverageKm", { valueAsNumber: true })}
                    placeholder="10"
                  />
                  <p className="text-xs text-cream/40 mt-1.5">
                    Distancia máxima desde la sucursal más cercana. Direcciones fuera de este radio serán rechazadas.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                    Tiempo Base de Preparación (Minutos)
                  </label>
                  <Input
                    type="number"
                    step="1"
                    min="5"
                    max="240"
                    {...register("basePrepTimeMinutes", { valueAsNumber: true })}
                    placeholder="25"
                  />
                  <p className="text-xs text-cream/40 mt-1.5">
                    Margen de cocina estándar utilizado en el cálculo de tiempo estimado de entrega.
                  </p>
                </div>
              </div>

              {/* Emergency Store Pause Switch */}
              <div className="bg-ink border-1.5 border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-sun" />
                      <label htmlFor="storePaused" className="font-bold text-sm text-cream cursor-pointer">
                        Pausar Tienda Temporalmente
                      </label>
                    </div>
                    <p className="text-xs text-cream/50 mt-0.5">
                      Suspende la recepción de nuevos pedidos en toda la plataforma (útil ante tormentas o colapso de pedidos).
                    </p>
                  </div>
                  <InputToggle
                    id="storePaused"
                    checked={Boolean(formValues.storePaused)}
                    onChange={() => setValue("storePaused", !formValues.storePaused, { shouldDirty: true })}
                    label="Pausar Tienda"
                  />
                </div>

                {formValues.storePaused && (
                  <div className="pt-3 border-t border-white/10">
                    <label className="block text-xs font-bold text-sun uppercase tracking-wider mb-1.5">
                      Mensaje para los clientes
                    </label>
                    <Input
                      type="text"
                      {...register("storePausedMessage")}
                      placeholder="En este momento no estamos tomando pedidos por exceso de demanda."
                    />
                    <p className="text-xs text-cream/40 mt-1">
                      Este mensaje se mostrará como banner prominente en la cabecera y en el carrito.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Reglas de Promociones */}
          {activeTab === "promotions" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/10 pb-4">
                <h2 className="font-display font-bold text-lg text-cream">Estrategia y Resolución de Promociones</h2>
                <p className="text-xs text-cream/50 mt-1 font-body">
                  Determiná cómo interactúan las ofertas cuando un pedido califica a múltiples beneficios.
                </p>
              </div>

              <div className="space-y-4">
                <label className="block text-xs font-bold text-cream uppercase tracking-wider">
                  Estrategia de Aplicación
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Opción A: Mayor beneficio */}
                  <div
                    onClick={() => setValue("promotionStrategy", "BEST_BENEFIT", { shouldDirty: true })}
                    className={`p-5 rounded-2xl border-1.5 cursor-pointer transition-all duration-200 flex flex-col justify-between gap-3 ${
                      formValues.promotionStrategy === "BEST_BENEFIT"
                        ? "bg-brand/10 border-brand shadow-[2px_2px_0px_rgba(227,27,36,0.3)]"
                        : "bg-surface/50 border-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display font-bold text-sm text-cream">
                        Mayor Beneficio al Cliente
                      </span>
                      <Badge variant={formValues.promotionStrategy === "BEST_BENEFIT" ? "primary" : "gray"}>
                        Recomendado
                      </Badge>
                    </div>
                    <p className="text-xs text-cream/60 leading-relaxed font-body">
                      Si un producto califica para varias promociones (ej. 2x1 y 15% OFF), el sistema calcula ambas y aplica automáticamente la que ofrezca el <strong>mayor ahorro económico</strong> al comprador. Evita pérdida de margen por descuentos duplicados.
                    </p>
                  </div>

                  {/* Opción B: Acumulables */}
                  <div
                    onClick={() => setValue("promotionStrategy", "STACKABLE", { shouldDirty: true })}
                    className={`p-5 rounded-2xl border-1.5 cursor-pointer transition-all duration-200 flex flex-col justify-between gap-3 ${
                      formValues.promotionStrategy === "STACKABLE"
                        ? "bg-brand/10 border-brand shadow-[2px_2px_0px_rgba(227,27,36,0.3)]"
                        : "bg-surface/50 border-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display font-bold text-sm text-cream">
                        Promociones Acumulables
                      </span>
                      <Badge variant={formValues.promotionStrategy === "STACKABLE" ? "sun" : "gray"}>
                        Agresivo
                      </Badge>
                    </div>
                    <p className="text-xs text-cream/60 leading-relaxed font-body">
                      Las promociones se suman entre sí (ej. descuento individual + combo + beneficio extra). Recomendado únicamente junto con un tope máximo de descuento configurado abajo.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                  Tope Máximo de Descuento por Pedido (%)
                </label>
                <div className="max-w-xs">
                  <Input
                    type="number"
                    step="1"
                    min="0"
                    max="100"
                    {...register("maxOrderDiscountPercent", { valueAsNumber: true })}
                    placeholder="50"
                  />
                </div>
                <p className="text-xs text-cream/40 mt-1.5">
                  Porcentaje máximo que puede bonificarse de una compra (ej. 50% garantiza que el cliente pague al menos la mitad del costo de la comida).
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: Beneficio de Cumpleaños */}
          {activeTab === "birthday" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/10 pb-4">
                <h2 className="font-display font-bold text-lg text-cream">Fidelización por Cumpleaños</h2>
                <p className="text-xs text-cream/50 mt-1 font-body">
                  Recompensá a los clientes registrados en el día o semana de su cumpleaños.
                </p>
              </div>

              <div className="bg-ink border-1.5 border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4">
                <div>
                  <label htmlFor="birthdayDiscountEnabled" className="font-bold text-sm text-cream cursor-pointer">
                    Activar Beneficio de Cumpleaños
                  </label>
                  <p className="text-xs text-cream/50 mt-0.5">
                    Otorga un descuento automático al cliente registrado que tenga su fecha de nacimiento registrada.
                  </p>
                </div>
                <InputToggle
                  id="birthdayDiscountEnabled"
                  checked={Boolean(formValues.birthdayDiscountEnabled)}
                  onChange={() => setValue("birthdayDiscountEnabled", !formValues.birthdayDiscountEnabled, { shouldDirty: true })}
                  label="Beneficio Cumpleaños"
                />
              </div>

              {formValues.birthdayDiscountEnabled && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  <div>
                    <Controller
                      control={control}
                      name="birthdayDiscountType"
                      render={({ field }) => (
                        <InputSelect
                          label="Tipo de Beneficio"
                          value={field.value}
                          onChange={field.onChange}
                          options={[
                            { value: "percentage", label: "Porcentaje de Descuento (%)" },
                            { value: "fixed", label: `Monto Fijo de Regalo (${CURRENCY_SYMBOL})` },
                          ]}
                        />
                      )}
                    />
                    <p className="text-xs text-cream/40 mt-1.5">
                      Elegí si se descuenta un porcentaje sobre el subtotal o un valor en pesos directo.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                      Valor del Beneficio ({formValues.birthdayDiscountType === "percentage" ? "%" : CURRENCY_SYMBOL})
                    </label>
                    <Input
                      type="number"
                      step={formValues.birthdayDiscountType === "percentage" ? "1" : "0.01"}
                      min="0"
                      max={formValues.birthdayDiscountType === "percentage" ? "100" : undefined}
                      {...register("birthdayDiscountValue", { valueAsNumber: true })}
                      placeholder={formValues.birthdayDiscountType === "percentage" ? "20" : "5000"}
                    />
                    <p className="text-xs text-cream/40 mt-1.5">
                      {formValues.birthdayDiscountType === "percentage"
                        ? "Porcentaje a bonificar (ej. 20%)"
                        : "Monto en pesos a restar del pedido"}
                    </p>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-cream uppercase tracking-wider mb-2">
                      Ventana de Vigencia (Días de margen)
                    </label>
                    <Input
                      type="number"
                      step="1"
                      min="0"
                      max="30"
                      {...register("birthdayValidityDays", { valueAsNumber: true })}
                      placeholder="3"
                    />
                    <p className="text-xs text-cream/40 mt-1.5">
                      Cantidad de días antes y después del cumpleaños en que se puede canjear (ej. 3 días = semana de cumpleaños). Máximo 1 canje por año por usuario.
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-surface/60 border border-white/10 rounded-2xl p-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-cyan shrink-0 mt-0.5" />
                <div className="text-xs text-cream/70 leading-relaxed font-body">
                  <strong>¿Cómo funciona para el cliente?</strong> Cuando un usuario registrado con fecha de nacimiento validada inicia checkout durante su semana de cumpleaños, el sistema detecta la fecha, verifica que no haya tenido otro pedido bonificado en el año en curso y agrega automáticamente el ítem <em>"Beneficio de Cumpleaños"</em> al resumen de compra.
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </>
  );
}
