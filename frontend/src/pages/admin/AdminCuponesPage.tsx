import React, { useState } from "react";
import {
  Edit2,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import RowActions from "../../components/ui/RowActions";
import SectionHeader from "../../components/ui/SectionHeader";
import { useAuth } from "../../context/AuthContext";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import { useScrollLock } from "../../hooks/useScrollLock";
import { isGlobalAdmin } from "../../utils/roles";
import { getErrorMessage } from "../../services/api";
import {
  CURRENCY_SYMBOL,
  formatCurrency,
  formatDateDMY,
} from "../../utils/format";
import {
  Coupon,
  CreateCouponPayload,
  useCoupons,
  useCreateCoupon,
  useDeleteCoupon,
  useToggleCoupon,
  useUpdateCoupon,
} from "../../services/coupons";

const STATUS_FILTERS = [
  { value: "", label: "Todos los estados", dot: "bg-cream/25" },
  { value: "true", label: "Activos", dot: "bg-emerald-400" },
  { value: "false", label: "Inactivos", dot: "bg-cream/10 border border-cream/25" },
];

export default function AdminCuponesPage() {
  const { user } = useAuth();
  const { alert } = useModal();
  const { confirmDelete } = useConfirm();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading, error, refetch } = useCoupons({
    page,
    limit: 20,
    search: search || undefined,
    isActive: statusFilter || undefined,
  });

  const createCoupon = useCreateCoupon();
  const updateCoupon = useUpdateCoupon();
  const toggleCoupon = useToggleCoupon();
  const deleteCoupon = useDeleteCoupon();

  // Estado para el modal de alta / edición
  const [modalOpen, setModalOpen] = useState(false);
  useScrollLock(modalOpen);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [formCode, setFormCode] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDiscountType, setFormDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [formDiscountValue, setFormDiscountValue] = useState("");
  const [formMinOrderAmount, setFormMinOrderAmount] = useState("0");
  const [formMaxUsesGlobal, setFormMaxUsesGlobal] = useState("");
  const [formMaxUsesPerUser, setFormMaxUsesPerUser] = useState("1");
  const [formStartDate, setFormStartDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setFormCode("");
    setFormDescription("");
    setFormDiscountType("percentage");
    setFormDiscountValue("");
    setFormMinOrderAmount("0");
    setFormMaxUsesGlobal("");
    setFormMaxUsesPerUser("1");
    setFormStartDate("");
    setFormEndDate("");
    setFormIsActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setFormCode(coupon.code);
    setFormDescription(coupon.description || "");
    setFormDiscountType(coupon.discountType);
    setFormDiscountValue(String(coupon.discountValue));
    setFormMinOrderAmount(String(coupon.minOrderAmount));
    setFormMaxUsesGlobal(coupon.maxUsesGlobal != null ? String(coupon.maxUsesGlobal) : "");
    setFormMaxUsesPerUser(String(coupon.maxUsesPerUser));
    setFormStartDate(coupon.startDate || "");
    setFormEndDate(coupon.endDate || "");
    setFormIsActive(coupon.isActive);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const val = Number(formDiscountValue);
    if (!formDiscountValue || isNaN(val) || val <= 0) {
      setFormError("El valor de descuento debe ser mayor a 0.");
      return;
    }
    if (formDiscountType === "percentage" && val > 100) {
      setFormError("El porcentaje de descuento no puede ser superior a 100%.");
      return;
    }
    const todayStr = new Date().toISOString().split("T")[0];
    if (formStartDate && formStartDate < todayStr && !editingCoupon) {
      setFormError("La fecha de inicio no puede ser anterior a la fecha de hoy.");
      return;
    }
    if (formStartDate && formEndDate && formEndDate < formStartDate) {
      setFormError("La fecha de expiración no puede ser anterior a la fecha de inicio.");
      return;
    }

    const payload: CreateCouponPayload = {
      code: formCode.trim().toUpperCase(),
      description: formDescription.trim() || null,
      discountType: formDiscountType,
      discountValue: val,
      minOrderAmount: Number(formMinOrderAmount) || 0,
      maxUsesGlobal: formMaxUsesGlobal ? Number(formMaxUsesGlobal) : null,
      maxUsesPerUser: Number(formMaxUsesPerUser) || 1,
      startDate: formStartDate || null,
      endDate: formEndDate || null,
      isActive: formIsActive,
    };

    try {
      if (editingCoupon) {
        await updateCoupon.mutateAsync({ id: editingCoupon.id, payload });
      } else {
        await createCoupon.mutateAsync(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  };

  const handleToggle = (coupon: Coupon) => {
    toggleCoupon.mutate(coupon.id, {
      onError: (err) => {
        void alert({ title: "Error", message: getErrorMessage(err) });
      },
    });
  };

  const handleDelete = async (coupon: Coupon) => {
    const ok = await confirmDelete({
      title: "Eliminar Cupón",
      message: `¿Estás seguro de que querés eliminar el cupón "${coupon.code}"? Si ya fue usado en pedidos, será desactivado para preservar el historial.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;

    deleteCoupon.mutate(coupon.id, {
      onSuccess: (res) => {
        if (res.deactivated) {
          void alert({ title: "Cupón desactivado", message: res.message });
        }
      },
      onError: (err) => {
        void alert({ title: "Error", message: getErrorMessage(err) });
      },
    });
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title="Cupones de Descuento"
        subtitle="Administrá los códigos promocionales para compras en el carrito, cupos y vigencias."
        action={
          <Button
            onClick={openCreateModal}
            variant="primary"
            size="md"
            className="self-start flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nuevo cupón
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <InputSearch
          placeholder="Buscar por código o descripción..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Buscar cupón"
        />
        <InputSelect
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          aria-label="Filtrar por estado"
          options={STATUS_FILTERS.map((f) => ({
            value: f.value,
            label: f.label,
            dotClass: f.dot,
          }))}
          size="sm"
          containerClassName="w-full sm:w-auto sm:min-w-[200px]"
        />
      </div>

      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0 mt-4">
        {isLoading ? (
          <div className="p-8 text-center text-cream/40">
            <div role="status" className="animate-pulse space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 bg-cream/5 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState
              title="Error al cargar cupones"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <EmptyState title='No hay cupones registrados. Hacé clic en "Nuevo cupón" para crear uno.' />
        ) : (
          <div role="table" aria-label="Cupones de descuento">
            <div
              role="row"
              className="hidden md:grid grid-cols-[1.5fr_1.2fr_1.2fr_1fr_0.8fr_4rem] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Código</span>
              <span role="columnheader">Descuento</span>
              <span role="columnheader">Cupo y Usos</span>
              <span role="columnheader">Vigencia</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">Acciones</span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((coupon) => {
                const isExpired = coupon.endDate && new Date().toISOString().split("T")[0] > coupon.endDate;
                const isLimitReached = coupon.maxUsesGlobal != null && coupon.currentUses >= coupon.maxUsesGlobal;
                const canManageCoupon =
                  isGlobalAdmin(user?.rol) ||
                  coupon.branchId === user?.branchId;

                return (
                  <div
                    key={coupon.id}
                    role="row"
                    className="grid grid-cols-[1fr_auto] md:grid-cols-[1.5fr_1.2fr_1.2fr_1fr_0.8fr_4rem] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center hover:bg-white/[0.03] text-white transition-colors"
                  >
                    <div role="cell" className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm tracking-wider px-2 py-0.5 rounded-lg bg-sun/15 text-sun border border-sun/30">
                          {coupon.code}
                        </span>
                        {isLimitReached && (
                          <Badge variant="rose" className="text-[10px]">Agotado</Badge>
                        )}
                        {isExpired && (
                          <Badge variant="rose" className="text-[10px]">Expirado</Badge>
                        )}
                      </div>
                      {coupon.description && (
                        <p className="text-xs text-cream/60 truncate mt-1">
                          {coupon.description}
                        </p>
                      )}
                    </div>

                    <div role="cell" className="text-xs">
                      <span className="font-bold text-emerald-400 text-sm">
                        {coupon.discountType === "percentage"
                          ? `${coupon.discountValue}% OFF`
                          : `${formatCurrency(coupon.discountValue)} OFF`}
                      </span>
                      {coupon.minOrderAmount > 0 && (
                        <p className="text-[11px] text-cream/60 mt-0.5">
                          Mín. {formatCurrency(coupon.minOrderAmount)}
                        </p>
                      )}
                    </div>

                    <div role="cell" className="text-xs">
                      <span className="font-semibold">
                        {coupon.currentUses} / {coupon.maxUsesGlobal != null ? coupon.maxUsesGlobal : "∞"} usos
                      </span>
                      <p className="text-[11px] text-cream/60 mt-0.5">
                        Máx. {coupon.maxUsesPerUser} por usuario
                      </p>
                    </div>

                    <div role="cell" className="text-xs text-cream/80">
                      {coupon.startDate || coupon.endDate ? (
                        <span className="tabular-nums">
                          {coupon.startDate ? formatDateDMY(coupon.startDate) : "Inicio"} al{" "}
                          {coupon.endDate ? formatDateDMY(coupon.endDate) : "Siempre"}
                        </span>
                      ) : (
                        <span className="text-cream/50">Sin límite de fecha</span>
                      )}
                    </div>

                    <div role="cell">
                      <button
                        type="button"
                        onClick={
                          canManageCoupon
                            ? () => handleToggle(coupon)
                            : undefined
                        }
                        disabled={!canManageCoupon}
                        title={
                          canManageCoupon
                            ? undefined
                            : "Los cupones globales solo los administra el administrador general."
                        }
                        className={`flex items-center gap-1.5 text-xs font-semibold ${
                          canManageCoupon
                            ? "cursor-pointer group"
                            : "cursor-default opacity-70"
                        }`}
                      >
                        {coupon.isActive ? (
                          <>
                            <ToggleRight className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                            <span className="text-emerald-300">Activo</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-5 h-5 text-cream/40 group-hover:scale-110 transition-transform" />
                            <span className="text-cream/50">Pausado</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div role="cell" className="text-right">
                      {canManageCoupon ? (
                        <RowActions
                          label="Acciones de cupón"
                          items={[
                            {
                              label: "Editar",
                              icon: <Edit2 className="w-4 h-4" />,
                              onClick: () => openEditModal(coupon),
                            },
                            {
                              label: "Eliminar",
                              icon: <Trash2 className="w-4 h-4" />,
                              danger: true,
                              onClick: () => handleDelete(coupon),
                            },
                          ]}
                        />
                      ) : (
                        <span className="text-cream/35">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {data && data.pagination.total > 0 && (
        <div className="mt-4">
          <Pagination
            page={page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            shown={data.data.length}
            entityLabel="cupones"
            hrefForPage={(p) => {
              const next = new URLSearchParams();
              if (p > 1) next.set("page", String(p));
              if (search) next.set("search", search);
              if (statusFilter) next.set("isActive", statusFilter);
              const q = next.toString();
              return q ? `?${q}` : "";
            }}
          />
        </div>
      )}

      {/* Modal de Alta / Edición */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-ink border-1.5 border-white/20 rounded-28 max-w-lg w-full p-6 text-cream shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h2 className="font-display font-bold text-lg text-white">
                {editingCoupon ? `Editar Cupón: ${editingCoupon.code}` : "Nuevo Cupón de Descuento"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-cream/60 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-cream/70 mb-1">Código Promocional *</label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="EJ: PIZZA20"
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white font-mono uppercase focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <InputSelect
                    label="Tipo de Descuento *"
                    value={formDiscountType}
                    onChange={(value) => setFormDiscountType(value as "percentage" | "fixed")}
                    options={[
                      { value: "percentage", label: "Porcentaje (% OFF)" },
                      { value: "fixed", label: `Monto Fijo (${CURRENCY_SYMBOL} OFF)` },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-cream/70 mb-1">
                    {formDiscountType === "percentage" ? "Porcentaje de Descuento (%) *" : `Monto a Descontar (${CURRENCY_SYMBOL}) *`}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formDiscountValue}
                    onChange={(e) => setFormDiscountValue(e.target.value)}
                    placeholder={formDiscountType === "percentage" ? "20" : "3000"}
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white focus:border-brand focus:outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-cream/70 mb-1">Compra Mínima ({CURRENCY_SYMBOL})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formMinOrderAmount}
                    onChange={(e) => setFormMinOrderAmount(e.target.value)}
                    placeholder="0 = Sin mínimo"
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-cream/70 mb-1">Descripción / Nota Interna</label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Ej: Promo relámpago fin de semana"
                  className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-cream/70 mb-1">Límite Global de Usos</label>
                  <input
                    type="number"
                    min="1"
                    value={formMaxUsesGlobal}
                    onChange={(e) => setFormMaxUsesGlobal(e.target.value)}
                    placeholder="Vacío = Ilimitado"
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-cream/70 mb-1">Usos Máximos por Usuario *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formMaxUsesPerUser}
                    onChange={(e) => setFormMaxUsesPerUser(e.target.value)}
                    placeholder="1"
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-white focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-cream/70 mb-1">Fecha Inicio Vigencia</label>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    style={{ colorScheme: "dark" }}
                    className="w-full bg-black/60 border border-white/20 rounded-xl px-3 py-2 text-white [color-scheme:dark] cursor-pointer focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-cream/70 mb-1">Fecha Expiración</label>
                  <input
                    type="date"
                    min={formStartDate || new Date().toISOString().split("T")[0]}
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    style={{ colorScheme: "dark" }}
                    className="w-full bg-black/60 border border-white/20 rounded-xl px-3 py-2 text-white [color-scheme:dark] cursor-pointer focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="couponActive"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="rounded border-white/20 bg-black/50 text-brand focus:ring-0"
                />
                <label htmlFor="couponActive" className="text-xs text-cream/90 font-semibold cursor-pointer">
                  Habilitar cupón inmediatamente
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={createCoupon.isPending || updateCoupon.isPending}
                >
                  {createCoupon.isPending || updateCoupon.isPending ? "Guardando..." : "Guardar Cupón"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}


