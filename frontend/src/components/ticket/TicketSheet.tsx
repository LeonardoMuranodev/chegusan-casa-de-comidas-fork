import type { OrderDto } from "../../services/orders";
import { formatBranchAddress, formatPrice } from "../../utils/format";
import AppliedPromotionsList from "../pedidos/AppliedPromotionsList";
import CustomizationList from "../pedidos/CustomizationList";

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

export default function TicketSheet({
  order,
  pedidoId,
}: {
  order: OrderDto | null | undefined;
  pedidoId: string;
}) {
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
    <div className="bg-white text-ink rounded-2xl shadow-2xl max-w-md mx-auto p-6 font-mono text-[13px] leading-relaxed print:max-w-none print:shadow-none print:rounded-none print:p-0">
      <div className="text-center">
        <p className="font-display font-black tracking-[0.25em] text-lg">
          CHE GUSAN
        </p>
        <p className="font-bold tracking-[0.18em] text-xs mt-1">
          COMPROBANTE DE PAGO
        </p>
        <p className="mt-1">Nº {order?.id.slice(0, 8).toUpperCase() ?? pedidoId}</p>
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

      <p className="font-bold tracking-[0.18em] text-xs text-center">DETALLE</p>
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
            <CustomizationList
              customizations={detail.customizations}
              className="text-[11px] text-ink/70"
            />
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
          <>
            <div className="flex justify-between">
              <span>Descuentos (promos)</span>
              <span>-AR$ {formatPrice(Number(order.discount))}</span>
            </div>
            <AppliedPromotionsList
              promotions={order.appliedPromotions}
              tone="light"
              className="pl-2 border-l border-ink/15"
            />
          </>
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

      {order?.kitchenNote?.trim() && (
        <div className="mt-2 p-2 rounded bg-ink/5 border border-ink/20 text-xs">
          <p className="font-bold tracking-wider uppercase text-[10px]">Nota para la cocina:</p>
          <p className="whitespace-pre-line font-medium mt-0.5">{order.kitchenNote.trim()}</p>
        </div>
      )}

      <div className="text-center mt-4">
        <p className="font-bold">¡Gracias por tu compra!</p>
        <p className="text-[10px] text-ink/60 mt-2">
          {FISCAL_DATA.businessName} · CUIT {FISCAL_DATA.cuit} · Condición de
          venta {FISCAL_DATA.saleCondition}
        </p>
      </div>
    </div>
  );
}