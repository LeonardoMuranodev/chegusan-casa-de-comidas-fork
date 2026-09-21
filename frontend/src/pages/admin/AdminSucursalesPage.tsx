import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useBranches, useDeleteBranch } from "../../services/branches";
import { getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { Store, Pencil, Trash2, Search, ChevronLeft, ChevronRight, MapPin, Check, ChevronDown } from "lucide-react";

const ACTIVE_FILTERS = [
  { value: "", label: "Todas", dot: "bg-cream/25" },
  { value: "true", label: "Activas", dot: "bg-emerald-400" },
  { value: "false", label: "Inactivas", dot: "bg-cream/10 border border-cream/25" },
];

export default function AdminSucursalesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const isActive = searchParams.get("isActive");

  const activeFilter = ACTIVE_FILTERS.find((f) => f.value === (isActive || "")) ?? ACTIVE_FILTERS[0];

  const [searchInput, setSearchInput] = useState(search);

  // debounce 300ms
  useEffect(() => {
    const t = setTimeout(() => {
      const cur = searchParams.get("search") || "";
      if (searchInput.trim() !== cur) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) next.set("search", searchInput.trim());
        else next.delete("search");
        next.set("page", "1");
        setSearchParams(next);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => setSearchInput(search), [search]);

  const { data, isLoading, error, refetch } = useBranches({
    page,
    limit,
    search: search || undefined,
    isActive: isActive !== null && isActive !== "" ? isActive === "true" : undefined,
  });

  const deleteBranch = useDeleteBranch();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    deleteBranch.mutate(confirmDelete.id, {
      onError: (err) => alert(getErrorMessage(err)),
    });
    setConfirmDelete(null);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="font-display font-extrabold text-28 tracking-tight text-cream flex items-center gap-3">
          <Store className="w-7 h-7 text-brand" />
          Sucursales
        </h1>
        <Link
          to="/admin/sucursales/nuevo"
          className="bg-brand text-white rounded-full px-5 py-2.5 text-sm font-bold flex items-center gap-2 hover:opacity-90 transition self-start"
        >
          <MapPin className="w-4 h-4" />
          Nueva sucursal
        </Link>
      </div>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="p-4 border-b border-cream/10 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/40" />
            <input
              type="text"
              placeholder="Buscar por nombre o dirección..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full h-10 bg-cream/5 border border-cream/15 rounded-full pl-10 pr-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/50"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={filterOpen}
              className="h-10 bg-cream/5 border-1.5 border-cream/15 rounded-full pl-4 pr-3 flex items-center justify-between gap-2 text-sm text-cream outline-none focus:border-brand/60 cursor-pointer min-w-[140px]"
            >
              <span className="flex items-center gap-2 font-bold">
                <span className={`w-2 h-2 rounded-full ${activeFilter.dot}`} />
                {activeFilter.label}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-cream/50 transition-transform ${filterOpen ? "rotate-180" : ""}`}
              />
            </button>

            {filterOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setFilterOpen(false)} />
                <div
                  role="listbox"
                  className="absolute z-50 mt-2 w-full min-w-[140px] right-0 sm:right-auto bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl"
                >
                  {ACTIVE_FILTERS.map((f) => {
                    const selected = f.value === activeFilter.value;
                    return (
                      <button
                        key={f.value || "todas"}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          updateParam("isActive", f.value);
                          setFilterOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                          selected
                            ? "bg-brand/15 text-brand"
                            : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${f.dot}`} />
                          {f.label}
                        </span>
                        {selected && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-cream/40">
            <div className="animate-pulse space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 bg-cream/5 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState title="Error al cargar sucursales" error={error} onRetry={() => refetch()} />
          </div>
        ) : !data?.data.length ? (
          <div className="p-8 text-center text-cream/40 text-sm font-bold">No hay sucursales para mostrar.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cream/10 text-cream/50 text-xs tracking-wider uppercase">
                  <th className="text-left px-4 py-3 font-bold">Imagen</th>
                  <th className="text-left px-4 py-3 font-bold">Nombre</th>
                  <th className="text-left px-4 py-3 font-bold">Dirección</th>
                  <th className="text-left px-4 py-3 font-bold hidden sm:table-cell">Teléfono</th>
                  <th className="text-left px-4 py-3 font-bold hidden md:table-cell">Estado</th>
                  <th className="text-right px-4 py-3 font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((b) => (
                  <tr key={b.id} className="border-b border-cream/5 hover:bg-cream/5 transition-colors">
                    <td className="px-4 py-3">
                      {b.imageUrl ? (
                        <img src={b.imageUrl} alt={b.name} className="w-10 h-10 rounded-lg object-cover border border-cream/15" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-cream/10 border border-cream/15 grid place-items-center">
                          <Store className="w-4 h-4 text-cream/30" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-cream font-bold whitespace-nowrap">{b.name}</td>
                    <td className="px-4 py-3 text-cream/70 max-w-[180px] truncate" title={b.addressText}>
                      {b.addressText}
                    </td>
                    <td className="px-4 py-3 text-cream/70 hidden sm:table-cell">{b.phone || "—"}</td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          b.isActive
                            ? "bg-emerald/15 text-emerald border-emerald/25"
                            : "bg-cream/10 text-cream/50 border-cream/15"
                        }`}
                      >
                        {b.isActive ? "Activa" : "Inactiva"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/sucursales/${b.id}/editar`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:text-brand hover:bg-brand/10 transition"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => setConfirmDelete({ id: b.id, name: b.name })}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="p-4 border-t border-cream/10 flex items-center justify-between text-sm text-cream/50">
            <span className="font-bold">
              {data.pagination.total} sucursal{data.pagination.total !== 1 ? "es" : ""}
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
        title="Eliminar sucursal"
        message={`¿Seguro que querés eliminar ${confirmDelete?.name}? Se bloqueará si tiene usuarios o pedidos.`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
