import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAdminOrders } from "../../services/orders";
import { useBranches } from "../../services/branches";
import ErrorState from "../../components/ui/ErrorState";
import AdminOrderFilters from "../../components/admin/AdminOrderFilters";
import AdminOrdersTable from "../../components/admin/AdminOrdersTable";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function AdminPedidosPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const status = searchParams.get("status") || "";
  const branchId = searchParams.get("branchId") || "";
  const search = searchParams.get("search") || "";

  const [searchInput, setSearchInput] = useState(search);

  const { data, isLoading, error, refetch } = useAdminOrders({
    page,
    limit,
    status: status || undefined,
    branchId: branchId || undefined,
    search: search || undefined,
  });

  const { data: branchesData } = useBranches({ limit: 50, isActive: true });
  const branches = branchesData?.data ?? [];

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
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="font-display font-extrabold text-28 tracking-tight text-cream">
          Pedidos
        </h1>
        {data && (
          <span className="text-sm text-cream/50 font-bold">
            {data.pagination.total} pedido{data.pagination.total !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <AdminOrderFilters
          status={status}
          branchId={branchId}
          search={search}
          searchInput={searchInput}
          onStatusChange={(v) => updateParam("status", v)}
          onBranchChange={(v) => updateParam("branchId", v)}
          onSearchInputChange={setSearchInput}
          onSearchSubmit={handleSearch}
          branches={branches}
        />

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
            <ErrorState
              title="Error al cargar pedidos"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : (
          <AdminOrdersTable orders={data?.data ?? []} />
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="p-4 border-t border-cream/10 flex items-center justify-between text-sm text-cream/50">
            <span className="font-bold">
              Página {page} de {data.pagination.totalPages}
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
    </div>
  );
}
