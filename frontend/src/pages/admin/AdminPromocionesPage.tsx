import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { usePromotions, useUpdatePromotion, useDeletePromotion } from "../../services/promotions";
import { getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import ConfirmModal from "../../components/ui/ConfirmModal";
import PromotionCard from "../../components/admin/PromotionCard";

export default function AdminPromocionesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 12;
  const search = searchParams.get("search") || "";
  const isActive = searchParams.get("isActive");

  const [searchInput, setSearchInput] = useState(search);

  const { data, isLoading, error, refetch } = usePromotions({
    page,
    limit,
    search: search || undefined,
    isActive: isActive && isActive !== "" ? isActive === "true" : undefined,
  });

  const updatePromotion = useUpdatePromotion();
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam("search", searchInput.trim());
  };

  const handleToggle = (id: string, current: boolean) => {
    setTogglingId(id);
    updatePromotion.mutate(
      { id, isActive: !current },
      {
        onError: (err) => {
          alert(getErrorMessage(err));
        },
        onSettled: () => setTogglingId(null),
      },
    );
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    deletePromotion.mutate(confirmDelete.id, {
      onError: (err) => {
        alert(getErrorMessage(err));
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
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/40" />
              <input
                type="text"
                placeholder="Buscar por nombre..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full h-10 bg-cream/5 border border-cream/15 rounded-full pl-10 pr-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/50"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 bg-brand/15 border border-brand/25 text-brand rounded-full text-sm font-bold hover:bg-brand/25 transition cursor-pointer"
            >
              Buscar
            </button>
          </form>

          <select
            value={isActive || ""}
            onChange={(e) => updateParam("isActive", e.target.value)}
            className="h-10 bg-cream/5 border border-cream/15 rounded-full px-4 text-sm text-cream outline-none focus:border-brand/50 cursor-pointer appearance-none min-w-[130px]"
          >
            <option value="" className="text-ink">Todas</option>
            <option value="true" className="text-ink">Activas</option>
            <option value="false" className="text-ink">Inactivas</option>
          </select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 bg-cream/5 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState title="Error al cargar promociones" error={error} onRetry={() => refetch()} />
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
                onToggle={() => handleToggle(promo.id, promo.isActive)}
                toggleDisabled={togglingId === promo.id}
                onEdit={() => navigate(`/admin/promociones/${promo.id}/editar`)}
                onDelete={() => setConfirmDelete({ id: promo.id, name: promo.name })}
              />
            ))}
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="mt-4 pt-4 border-t border-cream/10 flex items-center justify-between text-sm text-cream/50">
            <span className="font-bold">
              {data.pagination.total} promoción{data.pagination.total !== 1 ? "es" : ""}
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
    </div>
  );
}