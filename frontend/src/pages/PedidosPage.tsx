import { useState } from "react";
import { Navigate } from "react-router-dom";
import ActionButton from "../components/ui/ActionButton";
import Card from "../components/ui/Card";
import { Skeleton } from "../components/ui/Skeleton";
import StatsGrid from "../components/pedidos/StatsGrid";
import OrdersTable from "../components/pedidos/OrdersTable";
import { useOrders } from "../services/orders";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function PedidosPage() {
  const { isAuthenticated, loading } = useAuth();
  const [page, setPage] = useState(1);
  const limit = 20;
  const { data, isLoading, isError, error, refetch } = useOrders(page, limit);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 w-full">
        <Skeleton variant="page" className="rounded-28" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const orders = data?.data ?? [];
  const pagination = data?.pagination as
    | { total: number; totalPages: number }
    | undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 w-full">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-display font-extrabold text-32 tracking-tight">
            Pedidos
          </h1>
          <p className="text-sm text-white/60 mt-1">
            Consultá el detalle y el estado de tus pedidos
          </p>
        </div>
        <ActionButton
          to="/catalogo"
          variant="brand"
          size="md"
          className="hidden md:inline-flex"
        >
          Pedir de nuevo
        </ActionButton>
      </div>

      <StatsGrid />

      {isLoading && (
        <Card className="mt-6 bg-cream/8 rounded-28 p-10 text-center" padding="p-10">
          Cargando pedidos...
        </Card>
      )}
      {isError && (
        <Card className="mt-6 bg-cream/8 p-6 text-center" padding="p-6">
          <p className="text-sm text-white/60">{getErrorMessage(error)}</p>
          <ActionButton
            onClick={() => refetch()}
            variant="brand"
            size="sm"
            className="mt-3 px-6"
          >
            Reintentar
          </ActionButton>
        </Card>
      )}
      {!isLoading && !isError && <OrdersTable orders={orders} />}

      {!isLoading && !isError && pagination && (
        <div className="mt-6 flex flex-col items-center gap-3">
          <p className="text-xs text-white/40">
            Mostrando {orders.length} de {pagination.total} pedidos
          </p>
          <div className="flex gap-2">
            <ActionButton
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              variant="secondary"
              size="sm"
            >
              Anterior
            </ActionButton>
            <span className="text-xs text-white/60 py-2">
              Página {page} de {pagination.totalPages}
            </span>
            <ActionButton
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              variant="secondary"
              size="sm"
            >
              Siguiente
            </ActionButton>
          </div>
        </div>
      )}
    </div>
  );
}
