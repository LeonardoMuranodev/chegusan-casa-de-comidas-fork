import Button from "../ui/Button";
import Card from "../ui/Card";
import AppliedPromotionsList from "../pedidos/AppliedPromotionsList";
import CustomizationList from "../pedidos/CustomizationList";
import type { OrderDto } from "../../services/orders";
import { formatCurrency } from "../../utils/format";

type Props = {
  order?: OrderDto;
};

export default function OrderSummaryCard({ order }: Props) {
  if (!order) {
    return (
      <Card>
        <p role="status" className="text-sm text-white/60">
          Cargando resumen...
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex justify-between items-center">
        <span className="font-display font-bold">
          Pedido{" "}
          <span className="font-body tabular-nums">
            #{order.id.slice(0, 8).toUpperCase()}
          </span>
        </span>
      </div>
      <div className="mt-3 grid gap-2 text-sm">
        {order.orderDetails?.map((detail) => (
          <div key={detail.id} className="flex justify-between gap-3">
            <div>
              <span className="text-white/90">
                {detail.product?.name ?? "Producto"} x{detail.quantity}
              </span>
              <CustomizationList customizations={detail.customizations} />
            </div>
            <span className="font-bold text-white">
              {formatCurrency(Number(detail.unitPrice) * detail.quantity)}
            </span>
          </div>
        ))}
        {order.observations?.trim() && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-2 text-xs">
            <span className="font-bold">Observaciones: </span>
            <span className="whitespace-pre-line text-white/80">
              {order.observations.trim()}
            </span>
          </div>
        )}
        {Number(order.discount) > 0 && (
          <div className="grid gap-1.5">
            <div className="flex justify-between">
              <span className="text-white/90">Descuentos</span>
              <span className="font-bold text-emerald-400">
                − {formatCurrency(Number(order.discount))}
              </span>
            </div>
            <AppliedPromotionsList
              promotions={order.appliedPromotions}
              className="pl-2 border-l border-emerald-400/20"
            />
          </div>
        )}
        <div className="border-t border-white/10 pt-3 flex justify-between items-center">
          <span className="font-display font-bold">Total</span>
          <span className="font-extrabold text-xl">
            {formatCurrency(order.total)}
          </span>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button to="/pedidos" variant="primary" className="flex-1">
          Ver historial
        </Button>
        <Button to="/catalogo" variant="secondary" className="flex-1">
          Volver al menú
        </Button>
      </div>
    </Card>
  );
}
