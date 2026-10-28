import { Minus, Plus, Trash2 } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import TwoForOneHint from "../TwoForOneHint";
import { formatPrice } from "../../utils/format";
import type { Product, ProductOption } from "../../types/product";
import type { TwoForOneHintInfo } from "../../utils/promotion";
import { customizationLabel, lineUnitPrice, sortCustomizations } from "../../utils/customization";

interface CardCartProps {
  product: Product;
  options: ProductOption[];
  lineId: string;
  quantity: number;
  promo: { amount: number; label?: string | null };
  /** Aviso cuando falta una unidad para desbloquear el 2x1. */
  promoHint?: TwoForOneHintInfo | null;
  /** Etiqueta breve cuando la línea participa de un combo aplicado (ej. "En combo"). */
  badge?: string | null;
  lineTotal: number;
  /** false cuando el producto ya alcanzó el stock disponible en el carrito. */
  canIncrease?: boolean;
  onRemove: (lineId: string) => void;
  onUpdateQuantity: (lineId: string, delta: 1 | -1) => void;
}

export default function CardCart({
  product,
  options,
  lineId,
  quantity,
  promo,
  promoHint,
  badge,
  lineTotal,
  canIncrease = true,
  onRemove,
  onUpdateQuantity,
}: CardCartProps) {
  const unitPrice = lineUnitPrice(product, options);
  const sortedOptions = sortCustomizations(options);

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
            {badge ? (
              <span className="inline-flex items-center rounded-full border border-cyan-400/50 bg-cyan-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 mt-1">
                {badge}
              </span>
            ) : null}
            <div className="text-xs text-white/80">
              {product.description}
            </div>
            {sortedOptions.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {sortedOptions.map((option) => (
                  <span
                    key={option.id}
                    className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-white/80"
                  >
                    {customizationLabel(option)}
                  </span>
                ))}
              </div>
            )}
            <div className="text-xs font-bold mt-1 text-white tabular-nums">
              {promo.amount > 0 ? (
                <>
                  <span className="line-through text-white/40 mr-1.5">
                    AR$ {formatPrice(unitPrice)}
                  </span>
                  AR${" "}
                  {formatPrice(
                    Math.max(0, unitPrice - promo.amount / quantity),
                  )}
                </>
              ) : (
                <>AR$ {formatPrice(unitPrice)}</>
              )}
            </div>
          </div>
          <Button
            onClick={() => onRemove(lineId)}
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
              onClick={() => onUpdateQuantity(lineId, -1)}
              variant="secondary"
              size="iconSm"
              aria-label={`Reducir cantidad de ${product.name}`}
            >
              <Minus className="w-5 h-5" aria-hidden="true" />
            </Button>
            <span className="w-10 text-center font-body font-bold tabular-nums">
              {quantity}
            </span>
            <Button
              onClick={() => onUpdateQuantity(lineId, 1)}
              disabled={!canIncrease}
              variant="secondary"
              size="iconSm"
              aria-label={`Aumentar cantidad de ${product.name}`}
              title={canIncrease ? undefined : "Alcanzaste el stock disponible"}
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
        {promoHint && <TwoForOneHint hint={promoHint} className="mt-3" />}
      </div>
    </Card>
  );
}
