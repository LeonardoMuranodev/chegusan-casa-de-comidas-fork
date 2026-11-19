import { Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import PromotionCard from "../../components/admin/PromotionCard";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import { useAuth } from "../../context/AuthContext";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import { getErrorMessage } from "../../services/api";
import { isGlobalAdmin } from "../../utils/roles";
import { useAdminBranches } from "../../hooks/useAdminBranches";
import {
  useDeletePromotion,
  usePromotions,
  useUpdatePromotion,
} from "../../services/promotions";

const ACTIVE_FILTERS = [
  { value: "", label: "Todos los estados", dot: "bg-cream/25" },
  { value: "true", label: "Activas", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Inactivas",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminPromocionesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = isGlobalAdmin(user?.rol);
  const { alert } = useModal();
  const { confirmAction, confirmDelete } = useConfirm();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 12;
  const isActive = searchParams.get("isActive");
  const branchId = searchParams.get("branchId") || "";

  const { branches, isRegional } = useAdminBranches({ limit: 100, isActive: true });

  const { data, isLoading, error, refetch } = usePromotions({
    page,
    limit,
    isActive: isActive && isActive !== "" ? isActive === "true" : undefined,
    branchId: isRegional ? undefined : branchId || undefined,
  });

  const deletePromotion = useDeletePromotion();
  const updatePromotion = useUpdatePromotion();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleToggleActive = async (target: {
    id: string;
    name: string;
    isActive: boolean;
  }) => {
    if (!target.isActive) {
      updatePromotion.mutate(
        { id: target.id, isActive: true },
        {
          onError: (err) => {
            void alert({ title: "Atención", message: getErrorMessage(err) });
          },
        },
      );
      return;
    }
    const ok = await confirmAction({
      title: "Desactivar promoción",
      message: `¿Seguro que querés desactivar "${target.name}"? Dejará de mostrarse en la tienda hasta que la actives de nuevo.`,
      confirmLabel: "Desactivar",
    });
    if (!ok) return;
    updatePromotion.mutate(
      { id: target.id, isActive: false },
      {
        onError: (err) => {
          void alert({ title: "Atención", message: getErrorMessage(err) });
        },
      },
    );
  };

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirmDelete({
      title: "Eliminar promoción",
      message: `¿Seguro que querés eliminar la promoción "${target.name}"? Esta acción no se puede deshacer.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    deletePromotion.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "Atención", message: getErrorMessage(err) });
      },
    });
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title="Promociones"
        subtitle={
          canManage
            ? "Creá y administrá las promociones."
            : "Consultá las promociones globales y de tu sucursal."
        }
        action={
          canManage ? (
            <Button
              to="/admin/promociones/nuevo"
              variant="primary"
              size="md"
              className="self-start"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Nueva promoción
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <InputSelect
          value={isActive || ""}
            onChange={(value) => updateParam("isActive", value)}
          aria-label="Filtrar por estado"
          options={ACTIVE_FILTERS.map((filter) => ({
            value: filter.value,
            label: filter.label,
            dotClass: filter.dot,
          }))}
          size="sm"
          containerClassName="w-full sm:w-auto sm:min-w-[215px]"
        />

        {!isRegional && (
          <InputSelect
            value={branchId}
            onChange={(value) => updateParam("branchId", value)}
            aria-label="Filtrar por sucursal"
            options={[
              { value: "", label: "Todas las sucursales" },
              ...branches.map((branch) => ({
                value: branch.id,
                label: branch.name,
              })),
            ]}
            placeholder="Todas las sucursales"
            size="sm"
            containerClassName="w-full sm:w-auto sm:min-w-[215px]"
          />
        )}
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-label="Cargando…"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
        >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
              className="h-56 bg-cream/5 rounded-2xl animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-8">
          <ErrorState
            title="Error al cargar promociones"
            error={error}
            onRetry={() => refetch()}
          />
        </div>
      ) : !data?.data.length ? (
        <EmptyState title="No hay promociones para mostrar." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {data.data.map((promo) => (
              <PromotionCard
                key={promo.id}
                name={promo.name}
                type={promo.type}
                description={promo.description}
                validDays={promo.validDays}
                startTime={promo.startTime}
                endTime={promo.endTime}
                imageUrl={promo.imageUrl}
                isActive={promo.isActive}
                branchName={promo.branch?.name ?? "Global"}
              onEdit={
                canManage
                  ? () => navigate(`/admin/promociones/${promo.id}/editar`)
                  : undefined
              }
              onToggleActive={
                canManage
                  ? () =>
                      handleToggleActive({
                        id: promo.id,
                        name: promo.name,
                        isActive: promo.isActive,
                      })
                  : undefined
              }
              onDelete={
                canManage
                  ? () => handleDelete({ id: promo.id, name: promo.name })
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {data && data.pagination.total > 0 && (
        <Pagination
          page={page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          shown={data.data.length}
          entityLabel="promociones"
          hrefForPage={(page) => {
            const next = new URLSearchParams(searchParams);
            if (page <= 1) next.delete("page");
            else next.set("page", String(page));
            const qs = next.toString();
            return qs ? `?${qs}` : "?";
          }}
        />
      )}
    </>
  );
}



