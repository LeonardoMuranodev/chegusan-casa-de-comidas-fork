import { useRef, useState } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import OrderStatusTimeline from "../components/seguimiento/OrderStatusTimeline";
import OrderSummaryCard from "../components/seguimiento/OrderSummaryCard";
import EstimateCountdown from "../components/seguimiento/EstimateCountdown";
import DeliveryInfo from "../components/seguimiento/DeliveryInfo";
import OrderBadge from "../components/pedidos/OrderBadge";
import Button from "../components/ui/Button";
import Breadcrumb from "../components/ui/Breadcrumb";
import Card from "../components/ui/Card";
import SectionHeader from "../components/ui/SectionHeader";
import { PageLoaderSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useModal } from "../context/ModalContext";
import { useConfirm } from "../hooks/useConfirm";
import { ApiError, getErrorMessage } from "../services/api";
import { useCancelOrder, useOrder } from "../services/orders";
import { useClientCancellableEstados, useTerminalEstados, useCancellationEstados } from "../services/orderStatuses";
import { formatBranchAddress } from "../utils/format";
import { isUuid, isValidationIdError } from "../utils/uuid";
import { cancellationReasonPrompt } from "../utils/cancellationReason";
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
  const cancelOrder = useCancelOrder();
  const isClientCancellableEstado = useClientCancellableEstados();
  const isTerminalEstado = useTerminalEstados();
  const isCancellationEstado = useCancellationEstados();
  const { alert, prompt } = useModal();
  const { confirmAction } = useConfirm();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);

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
  const handleCancel = async () => {
    if (!order) return;
    // Guardia síncrona contra el doble envío (ver AdminOrderDetailPage).
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const shortId = order.id.slice(0, 8).toUpperCase();
    try {
      const ok = await confirmAction({
        title: "Cancelar pedido",
        tone: "danger",
        message: `¿Confirmás cancelar el pedido #${shortId}? Esta acción no se puede deshacer.`,
        confirmLabel: "Sí, cancelar",
        cancelLabel: "Volver",
      });
      if (!ok) return;

      const reason = await prompt(cancellationReasonPrompt(shortId));
      if (reason === null) return;

      await cancelOrder.mutateAsync({ id: order.id, reason });
      await alert({
        title: "Pedido cancelado",
        message: `El pedido #${shortId} se canceló correctamente.`,
      });
    } catch (err) {
      await alert({
        title: "No se pudo cancelar el pedido",
        message: getErrorMessage(err),
      });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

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
        <div className="grid gap-6">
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
            {order?.currentStatus &&
              isClientCancellableEstado(order.currentStatus) && (
                <Button
                  onClick={handleCancel}
                  disabled={busy || cancelOrder.isPending}
                  variant="primary"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  Cancelar pedido
                </Button>
              )}
          </div>
        </Card>

        {order?.currentStatus && isCancellationEstado(order.currentStatus) && (
          <Card className="rounded-28 p-6" padding="p-6">
            <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
              Motivo de cancelación
            </h2>
            <p className="text-sm text-white font-semibold whitespace-pre-line">
              {order.cancellationReason?.trim() || "Sin motivo registrado"}
            </p>
          </Card>
        )}
        </div>

        <div className="grid gap-6">
          <EstimateCountdown
            order={order}
            isTerminal={order ? isTerminalEstado(order.currentStatus) : false}
          />
          <OrderSummaryCard order={order} />
          <DeliveryInfo
            deliveryAddress={order?.deliveryAddress ?? order?.user?.address}
            deliveryLatitude={order?.deliveryLatitude}
            deliveryLongitude={order?.deliveryLongitude}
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
