import { CheckCircle, Receipt } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import OrderStatusTimeline from "../components/seguimiento/OrderStatusTimeline";
import OrderSummaryCard from "../components/seguimiento/OrderSummaryCard";
import DeliveryInfo from "../components/seguimiento/DeliveryInfo";
import OrderBadge from "../components/pedidos/OrderBadge";
import Button from "../components/ui/Button";
import Breadcrumb from "../components/ui/Breadcrumb";
import Card from "../components/ui/Card";
import SectionHeader from "../components/ui/SectionHeader";
import { PageLoaderSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { ApiError, getErrorMessage } from "../services/api";
import { useOrder } from "../services/orders";
import { formatBranchAddress } from "../utils/format";
import { isUuid, isValidationIdError } from "../utils/uuid";
import NotFoundPage from "./NotFoundPage";

export default function SeguimientoPage() {
  const { id } = useParams();
  const pedidoId = id ?? "";
  const isInvalidId = Boolean(id && !isUuid(id));
  const { isAuthenticated, loading: authLoading } = useAuth();
  const {
    data: order,
    isLoading,
    isError,
    error,
  } = useOrder(isInvalidId ? "" : (id ?? ""));

  if (authLoading) {
    return <PageLoaderSkeleton className="rounded-28 h-100" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!id) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        <SectionHeader
          level="h1"
          title="Seguimiento de pedido"
          subtitle="Seleccioná un pedido desde tu historial."
        />
        <Link
          to="/pedidos"
          className="mt-4 inline-flex bg-brand text-white rounded-full px-6 py-2 min-h-11 items-center text-xs font-bold"
        >
          Ir a Pedidos
        </Link>
      </div>
    );
  }

  if (isInvalidId) {
    return <NotFoundPage />;
  }

  if (isLoading) {
    return <PageLoaderSkeleton className="rounded-28 h-100" />;
  }

  const branchAddress = order?.branch ? formatBranchAddress(order.branch) : "—";
  if (isError) {
    const isNotFound =
      error instanceof ApiError &&
      (error.status === 404 ||
        error.status === 403 ||
        error.code.includes("NOT_FOUND") ||
        error.code.includes("Forbidden") ||
        (error.status === 400 && isValidationIdError(error)));
    if (isNotFound) {
      return <NotFoundPage />;
    }
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        <SectionHeader level="h1" title={`Pedido #${pedidoId}`} />
        <Card className="bg-cream/8 p-6 text-center mt-6" padding="p-6">
          <p className="text-sm text-white/60">{getErrorMessage(error)}</p>
          <Link
            to="/pedidos"
            className="mt-3 inline-flex bg-brand text-white rounded-full px-6 py-2 min-h-11 items-center text-xs font-bold"
          >
            Ver historial
          </Link>
        </Card>
      </div>
    );
  }
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      <Breadcrumb
        items={[{ label: "Pedidos", to: "/pedidos" }, { label: "Seguimiento" }]}
      />

      <SectionHeader
        level="h1"
        title="Seguimiento de pedido"
        subtitle={`Pedido #${order?.id.slice(0, 8).toUpperCase() ?? pedidoId}`}
      />

      <div className="grid lg:grid-cols-[1.5fr_360px] gap-6">
        <Card className="rounded-28 p-6" padding="p-6">
          <div className="font-display font-bold flex items-center gap-2">
            <CheckCircle className="w-5 h-5" aria-hidden="true" />
            Estado actual —{" "}
            {order?.currentStatus && (
              <OrderBadge estado={order.currentStatus} />
            )}
          </div>
          <OrderStatusTimeline
            statusHistories={order?.statusHistories}
            currentStatus={order?.currentStatus}
            branchAddress={branchAddress !== "—" ? branchAddress : undefined}
          />
          <div className="mt-6 flex flex-wrap gap-2">
            <Button to="/pedidos" variant="secondary">
              Ver todos los pedidos
            </Button>
            <Button
              to={`/ticket/${order?.id ?? pedidoId}`}
              variant="primary"
            >
              <Receipt className="w-4 h-4" aria-hidden="true" />
              Ver ticket
            </Button>
          </div>
        </Card>

        <div className="grid gap-6">
          <OrderSummaryCard order={order} />
          <DeliveryInfo
            deliveryAddress={order?.deliveryAddress ?? order?.user?.address}
            branch={order?.branch}
            userName={
              order?.user
                ? `${order.user.first_name} ${order.user.last_name ?? ""}`.trim()
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}
