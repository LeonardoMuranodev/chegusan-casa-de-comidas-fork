import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminOrderFilters from "../../components/admin/AdminOrderFilters";
import AdminOrdersTable from "../../components/admin/AdminOrdersTable";
import ErrorState from "../../components/ui/ErrorState";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import { useAdminBranches } from "../../hooks/useAdminBranches";
import { useAdminOrders } from "../../services/orders";

export default function AdminPedidosPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Number(searchParams.get("page")) || 1;
  const limit = 20;
  // El catálogo de estados es configurable: cualquier string no vacío se
  // pasa tal cual al backend, que valida contra los estados vigentes.
  const status = searchParams.get("status") || "";
  const branchId = searchParams.get("branchId") || "";
  const search = searchParams.get("search") || "";

  const [searchInput, setSearchInput] = useState(search);

  // Debounce 300ms: filtra mientras se escribe (el Enter aplica al instante).
  useEffect(() => {
    const t = setTimeout(() => {
      const cur = searchParams.get("search") || "";
      if (searchInput.trim() !== cur) {
        updateParam("search", searchInput.trim());
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => setSearchInput(search), [search]);

  const { branches, isRegional, scopedBranchId } = useAdminBranches({
    limit: 50,
    isActive: true,
  });
  const effectiveBranchId = isRegional ? scopedBranchId ?? "" : branchId;

  const { data, isLoading, error, refetch } = useAdminOrders({
    page,
    limit,
    status: status || undefined,
    branchId: effectiveBranchId || undefined,
    search: search || undefined,
  });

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

  return (
    <>
      <SectionHeader
        level="h1"
        title="Pedidos"
        subtitle="Supervisá todos los pedidos."
      />

      <AdminOrderFilters
        status={status}
        branchId={effectiveBranchId}
        search={search}
        searchInput={searchInput}
        onStatusChange={(value) => updateParam("status", value)}
        onBranchChange={(value) => updateParam("branchId", value)}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={handleSearch}
        branches={branches}
        showBranchFilter={!isRegional}
      />

      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0">
        {isLoading ? (
          <div className="p-8 text-center text-cream/40">
            <div
              role="status"
              aria-label="Cargando…"
              className="animate-pulse motion-reduce:animate-none space-y-3"
            >
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-12 bg-cream/5 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState
              title="Error al cargar pedidos"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : (
          <AdminOrdersTable orders={data?.data ?? []} />
        )}
      </div>

      {data && data.pagination.total > 0 && (
        <Pagination
          page={page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          shown={data.data.length}
          entityLabel="pedidos"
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
