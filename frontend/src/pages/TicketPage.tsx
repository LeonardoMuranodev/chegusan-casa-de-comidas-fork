import { ArrowLeft, Printer } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import Button from "../components/ui/Button";
import Breadcrumb from "../components/ui/Breadcrumb";
import SectionHeader from "../components/ui/SectionHeader";
import { PageLoaderSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { ApiError, getErrorMessage } from "../services/api";
import { useOrder } from "../services/orders";
import { formatBranchAddress, formatPrice } from "../utils/format";
import { isUuid, isValidationIdError } from "../utils/uuid";
import NotFoundPage from "./NotFoundPage";

// Mismo dato fiscal ficticio que genera el PDF en el backend (ticket.service.ts).
const FISCAL_DATA = {
  businessName: "Che Gusan S.A.",
  cuit: "30-71234567-8",
  vatCondition: "Responsable Inscripto",
  saleCondition: "Consumidor Final",
} as const;

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-1">
      <span className="text-[11px] font-bold uppercase tracking-widest text-ink/60">
        {label}
      </span>
      <span className="break-words">{value || "—"}</span>
    </div>
  );
}

export default function TicketPage() {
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

  if (isInvalidId) {
    return <NotFoundPage />;
  }

  if (isLoading) {
    return <PageLoaderSkeleton className="rounded-28 h-100" />;
  }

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
        <SectionHeader level="h1" title={`Comprobante #${pedidoId}`} />
        <div className="bg-cream/8 rounded-28 p-6 text-center mt-6">
          <p className="text-sm text-white/60">{getErrorMessage(error)}</p>
          <Button to="/pedidos" variant="primary" className="mt-3 px-6">
            Ver historial
          </Button>
        </div>
      </div>
    );
  }

  const branchAddress = order?.branch
    ? formatBranchAddress(order.branch)
    : "—";
  const branchPostal = order?.branch?.postalCode
    ? ` CP ${order.branch.postalCode}`
    : "";
  const subtotal =
    order?.orderDetails?.reduce(
      (sum, detail) => sum + Number(detail.unitPrice) * detail.quantity,
      0,
    ) ?? 0;
  const orderDate = new Date(order?.creationDate ?? new Date()).toLocaleString(
    "es-AR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      <div className="print:hidden">
        <Breadcrumb
          items={[
            { label: "Pedidos", to: "/pedidos" },
            { label: "Comprobante" },
          ]}
        />
        <SectionHeader
          level="h1"
          title="Comprobante de compra"
          subtitle={`Pedido #${order?.id.slice(0, 8).toUpperCase() ?? pedidoId}`}
        />
      </div>

      <div className="print:hidden flex gap-2">
        <Button
          to={`/seguimiento/${order?.id ?? pedidoId}`}
          variant="secondary"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Volver al seguimiento
        </Button>
        <Button onClick={() => window.print()} variant="primary">
          <Printer className="w-4 h-4" aria-hidden="true" />
          Imprimir ticket
        </Button>
      </div>

      <div className="bg-white text-ink rounded-2xl shadow-2xl max-w-md mx-auto p-6 font-mono text-[13px] leading-relaxed print:max-w-none print:shadow-none print:rounded-none print:p-0">
        <div className="text-center">
          <p className="font-display font-black tracking-[0.25em] text-lg">
            CHE GUSAN
          </p>
          <p className="font-bold tracking-[0.18em] text-xs mt-1">
            COMPROBANTE DE PAGO
          </p>
          <p className="mt-1">Nº {order?.id.slice(0, 8).toUpperCase()}</p>
          <p>Fecha: {orderDate}</p>
        </div>

        <div className="border-t-2 border-dashed border-ink/30 my-3" />

        <div className="grid gap-1.5">
          <Row label="Local" value={order?.branch?.name} />
          <Row
            label="Dirección"
            value={order?.branch ? `${branchAddress}${branchPostal}` : "—"}
          />
          <Row label="Teléfono" value={order?.branch?.phone} />
          <Row label="Pago" value={order?.paymentMethod} />
        </div>

        <div className="border-t border-dashed border-ink/30 my-3" />

        <div className="grid gap-1.5">
          <Row label="Razón social" value={FISCAL_DATA.businessName} />
          <Row label="CUIT" value={FISCAL_DATA.cuit} />
          <Row label="Cond. IVA" value={FISCAL_DATA.vatCondition} />
          <Row label="Cond. venta" value={FISCAL_DATA.saleCondition} />
        </div>

        <div className="border-t-2 border-dashed border-ink/30 my-3" />

        <p className="font-bold tracking-[0.18em] text-xs text-center">
          DETALLE
        </p>
        <div className="mt-2 grid gap-2">
          {order?.orderDetails?.map((detail) => (
            <div key={detail.id}>
              <p className="font-bold">{detail.product?.name ?? "Producto"}</p>
              <div className="flex justify-between gap-3">
                <span>
                  {detail.quantity} × AR$ {formatPrice(detail.unitPrice)}
                </span>
                <span className="font-bold">
                  AR$ {formatPrice(Number(detail.unitPrice) * detail.quantity)}
                </span>
              </div>
              {detail.observations?.trim() && (
                <p className="italic text-ink/60 text-xs">
                  ({detail.observations.trim()})
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="border-t-2 border-dashed border-ink/30 my-3" />

        <div className="grid gap-1.5">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>AR$ {formatPrice(subtotal)}</span>
          </div>
          {order != null && Number(order.discount) > 0 && (
            <div className="flex justify-between">
              <span>Descuentos (promos)</span>
              <span>-AR$ {formatPrice(Number(order.discount))}</span>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-ink/30 my-3" />

        <div className="flex justify-between items-center text-lg">
          <span className="font-display font-black">TOTAL</span>
          <span className="font-black tabular-nums">
            AR$ {formatPrice(order?.total ?? 0)}
          </span>
        </div>

        <div className="border-t-2 border-dashed border-ink/30 my-3" />

        {order?.deliveryAddress?.trim() && (
          <Row label="Entrega" value={order.deliveryAddress.trim()} />
        )}

        <div className="text-center mt-4">
          <p className="font-bold">¡Gracias por tu compra!</p>
          <p className="text-[10px] text-ink/60 mt-2">
            {FISCAL_DATA.businessName} · CUIT {FISCAL_DATA.cuit} · Condición de
            venta {FISCAL_DATA.saleCondition}
          </p>
        </div>
      </div>
    </div>
  );
}