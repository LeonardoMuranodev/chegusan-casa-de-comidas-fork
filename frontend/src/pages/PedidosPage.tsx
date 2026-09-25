import { useState } from "react";
import { Navigate } from "react-router-dom";
import OrdersTable from "../components/pedidos/OrdersTable";
import StatsGrid from "../components/pedidos/StatsGrid";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Pagination from "../components/ui/Pagination";
import SectionHeader from "../components/ui/SectionHeader";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import { useOrders } from "../services/orders";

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
      <SectionHeader
        level="h1"
        title="Pedidos"
        subtitle="Consultá el detalle y el estado de tus pedidos"
        action={
          <Button
            to="/catalogo"
            variant="primary"
            size="md"
            className="hidden md:inline-flex"
          >
            Pedir de nuevo
          </Button>
        }
      />

      <div className="mt-6">
        <StatsGrid />
      </div>

      {isLoading && (
        <Card
          className="mt-6 bg-cream/8 rounded-28 p-10 text-center"
          padding="p-10"
        >
          Cargando pedidos...
        </Card>
      )}
      {isError && (
        <Card className="mt-6 bg-cream/8 p-6 text-center" padding="p-6">
          <p className="text-sm text-white/60">{getErrorMessage(error)}</p>
          <Button
            onClick={() => refetch()}
            variant="primary"
            size="sm"
            className="mt-3 px-6"
          >
            Reintentar
          </Button>
        </Card>
      )}
      {!isLoading && !isError && <OrdersTable orders={orders} />}

      {!isLoading && !isError && pagination && (
        <Pagination
          page={page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          shown={orders.length}
          entityLabel="pedidos"
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => p + 1)}
        />
      )}
    </div>
  );
}
