import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { InputSelect } from "../../components/ui/InputSelect";
import { usePromotions, useDeletePromotion } from "../../services/promotions";
import { getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import ConfirmModal from "../../components/ui/ConfirmModal";
import AlertModal from "../../components/ui/AlertModal";
import PromotionCard from "../../components/admin/PromotionCard";

const ACTIVE_FILTERS = [
  { value: "", label: "Todas", dot: "bg-cream/25" },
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
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 12;
  const isActive = searchParams.get("isActive");

  const { data, isLoading, error, refetch } = usePromotions({
    page,
    limit,
    isActive: isActive && isActive !== "" ? isActive === "true" : undefined,
  });

  const deletePromotion = useDeletePromotion();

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

  const handleDelete = () => {
    if (!confirmDelete) return;
    deletePromotion.mutate(confirmDelete.id, {
      onError: (err) => {
        setAlertMessage(getErrorMessage(err));
      },
    });
    setConfirmDelete(null);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="font-display font-extrabold text-28 tracking-tight text-cream">
          Promociones
        </h1>
        <Link
          to="/admin/promociones/nuevo"
          className="bg-brand text-white rounded-full px-5 py-2.5 text-sm font-bold flex items-center gap-2 hover:opacity-90 transition self-start"
        >
          <Plus className="w-4 h-4" />
          Nueva promoción
        </Link>
      </div>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden p-4">
        <div className="flex items-center justify-between gap-3 mb-4">
          <InputSelect
            value={isActive || ""}
            onChange={(v) => updateParam("isActive", v)}
            options={ACTIVE_FILTERS.map((f) => ({ value: f.value, label: f.label, dotClass: f.dot }))}
            size="sm"
          />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-56 bg-cream/5 rounded-2xl animate-pulse"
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
          <div className="p-8 text-center text-cream/40 text-sm font-bold">
            No hay promociones para mostrar.
          </div>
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
                productsCount={promo.products?.length}
                onEdit={() => navigate(`/admin/promociones/${promo.id}/editar`)}
                onDelete={() =>
                  setConfirmDelete({ id: promo.id, name: promo.name })
                }
              />
            ))}
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="mt-4 pt-4 border-t border-cream/10 flex items-center justify-between text-sm text-cream/50">
            <span className="font-bold">
              {data.pagination.total} promoción
              {data.pagination.total !== 1 ? "es" : ""}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateParam("page", String(page - 1))}
                disabled={page <= 1}
                className="w-8 h-8 rounded-lg flex items-center justify-center border border-cream/15 hover:bg-cream/10 transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-bold text-cream">
                {page} / {data.pagination.totalPages}
              </span>
              <button
                onClick={() => updateParam("page", String(page + 1))}
                disabled={page >= data.pagination.totalPages}
                className="w-8 h-8 rounded-lg flex items-center justify-center border border-cream/15 hover:bg-cream/10 transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar promoción"
        message={`¿Seguro que querés eliminar la promoción "${confirmDelete?.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
      />

      <AlertModal
        isOpen={!!alertMessage}
        onClose={() => setAlertMessage(null)}
        title="Atención"
        message={alertMessage || ""}
      />
    </div>
  );
}
