import { Minus, Plus, Trash2 } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { formatPrice } from "../../utils/format";
import type { Product } from "../../types/product";

interface CardCartProps {
  product: Product;
  quantity: number;
  promo: { amount: number; label?: string | null };
  lineTotal: number;
  onRemove: (id: string) => void;
  onUpdateQuantity: (id: string, delta: 1 | -1) => void;
}

export default function CardCart({
  product,
  quantity,
  promo,
  lineTotal,
  onRemove,
  onUpdateQuantity,
}: CardCartProps) {
  return (
    <Card className="p-4 flex gap-4">
      <div className="w-24 h-24 rounded-2xl overflow-hidden bg-zinc-900 shrink-0">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            width={96}
            height={96}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full grid place-items-center font-display font-extrabold text-white/25">
            CG
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between">
          <div className="min-w-0">
            <div
              className="font-display font-bold truncate"
              title={product.name}
            >
              {product.name}
            </div>
            <div className="text-xs text-white/80">
              {product.description}
            </div>
            <div className="text-xs font-bold mt-1 text-white tabular-nums">
              {promo.amount > 0 ? (
                <>
                  <span className="line-through text-white/40 mr-1.5">
                    AR$ {formatPrice(product.price)}
                  </span>
                  AR${" "}
                  {formatPrice(
                    Math.max(0, product.price - promo.amount / quantity),
                  )}
                </>
              ) : (
                <>AR$ {formatPrice(product.price)}</>
              )}
            </div>
          </div>
          <Button
            onClick={() => onRemove(product.id)}
            variant="secondary"
            size="iconSm"
            aria-label={`Eliminar ${product.name}`}
          >
            <Trash2 className="w-5 h-5" />
          </Button>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center bg-zinc-100 text-ink rounded-full p-1">
            <Button
              onClick={() => onUpdateQuantity(product.id, -1)}
              variant="secondary"
              size="iconSm"
              aria-label="Reducir cantidad"
            >
              <Minus className="w-5 h-5" aria-hidden="true" />
            </Button>
            <span className="w-10 text-center font-body font-bold tabular-nums">
              {quantity}
            </span>
            <Button
              onClick={() => onUpdateQuantity(product.id, 1)}
              variant="secondary"
              size="iconSm"
              aria-label="Aumentar cantidad"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
            </Button>
          </div>
          <div className="font-body font-bold text-lg text-right">
            {promo.amount > 0 && (
              <div className="block text-[10px] uppercase tracking-wider font-bold text-emerald-500 mb-0.5">
                {promo.label}
              </div>
            )}
            <span>
              {promo.amount > 0 && (
                <span className="line-through text-white/40 mr-1.5 text-sm font-normal">
                  {formatPrice(lineTotal)}
                </span>
              )}
              AR$ {formatPrice(lineTotal - promo.amount)}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
