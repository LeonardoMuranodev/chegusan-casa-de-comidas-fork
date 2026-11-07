import Button from "../ui/Button";
import Card from "../ui/Card";
import AppliedPromotionsList from "../pedidos/AppliedPromotionsList";
import CustomizationList from "../pedidos/CustomizationList";
import type { OrderDto } from "../../services/orders";
import { formatPrice } from "../../utils/format";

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
              AR$ {formatPrice(Number(detail.unitPrice) * detail.quantity)}
            </span>
          </div>
        ))}
        {Number(order.discount) > 0 && (
          <div className="grid gap-1.5">
            <div className="flex justify-between">
              <span className="text-white/90">Descuentos</span>
              <span className="font-bold text-emerald-400">
                − AR$ {formatPrice(Number(order.discount))}
              </span>
            </div>
            <AppliedPromotionsList
              promotions={order.appliedPromotions}
              className="pl-2 border-l border-emerald-400/20"
            />
          </div>
        )}
        {order.kitchenNote && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <span className="font-semibold block text-amber-300 mb-0.5">Nota para la cocina:</span>
            <p className="italic text-cream/90 whitespace-pre-line">"{order.kitchenNote}"</p>
          </div>
        )}
        <div className="border-t border-white/10 pt-3 flex justify-between items-center">
          <span className="font-display font-bold">Total</span>
          <span className="font-extrabold text-xl">
            AR$ {formatPrice(order.total)}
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
