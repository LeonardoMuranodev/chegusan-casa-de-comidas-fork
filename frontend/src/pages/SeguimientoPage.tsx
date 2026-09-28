import { CheckCircle } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import OrderStatusTimeline from "../components/seguimiento/OrderStatusTimeline";
import OrderSummaryCard from "../components/seguimiento/OrderSummaryCard";
import DeliveryInfo from "../components/seguimiento/DeliveryInfo";
import OrderBadge from "../components/pedidos/OrderBadge";
import type { PedidoEstado } from "../types/pedido";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { ApiError, getErrorMessage } from "../services/api";
import { useOrder } from "../services/orders";
import { formatBranchAddress } from "../utils/format";
import NotFoundPage from "./NotFoundPage";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidationIdError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  if (err.code !== "VALIDATION_ERROR") return false;
  return err.issues?.some((i: { field: string }) => i.field === "id") ?? false;
}

export default function SeguimientoPage() {
  const { id } = useParams();
  const pedidoId = id ?? "";
  const isInvalidId = Boolean(id && !UUID_RE.test(id));
  const { isAuthenticated, loading: authLoading } = useAuth();
  const {
    data: order,
    isLoading,
    isError,
    error,
  } = useOrder(isInvalidId ? "" : (id ?? ""));

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        <Skeleton variant="page" className="rounded-28 h-100" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!id) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        <h1 className="font-display font-extrabold text-32 tracking-tight text-balance">
          Seguimiento de pedido
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Seleccioná un pedido desde tu historial.
        </p>
        <Link
          to="/pedidos"
          className="mt-4 inline-flex bg-brand text-white rounded-full px-6 py-2 min-h-[44px] items-center text-xs font-bold"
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
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        <Skeleton variant="page" className="rounded-28 h-100" />
      </div>
    );
  }

  const branchAddress = order?.branch
    ? formatBranchAddress(order.branch)
    : "—";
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
        <h1 className="font-display font-extrabold text-32 tracking-tight text-balance">
          Pedido #{pedidoId}
        </h1>
        <Card className="bg-cream/8 p-6 text-center mt-6" padding="p-6">
          <p className="text-sm text-white/60">{getErrorMessage(error)}</p>
          <Link
            to="/pedidos"
            className="mt-3 inline-flex bg-brand text-white rounded-full px-6 py-2 min-h-[44px] items-center text-xs font-bold"
          >
            Ver historial
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      <h1 className="font-display font-extrabold text-32 tracking-tight text-balance">
        Seguimiento de pedido
      </h1>      <p className="text-sm text-white/60 mt-1">
        Pedido{" "}
        <span className="font-bold text-cream">
          #{order?.id.slice(0, 8).toUpperCase() ?? pedidoId}
        </span>{" "}
        —{" "}
        {order?.currentStatus && (
          <OrderBadge estado={order.currentStatus as PedidoEstado} />
        )}
      </p>

      <div className="grid lg:grid-cols-[1.5fr_360px] gap-6">
        <Card className="rounded-28 p-6" padding="p-6">
          <div className="font-display font-bold flex items-center gap-2">
            <CheckCircle className="w-5 h-5" aria-hidden="true" />
            Estado actual —{" "}
            {order?.currentStatus && (
              <OrderBadge estado={order.currentStatus as PedidoEstado} />
            )}
          </div>
          <OrderStatusTimeline
            statusHistories={order?.statusHistories}
            currentStatus={order?.currentStatus}
            branchAddress={branchAddress !== "—" ? branchAddress : undefined}
          />
          <div className="mt-6 flex">
            <Button to="/pedidos" variant="secondary">
              Ver todos los pedidos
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


