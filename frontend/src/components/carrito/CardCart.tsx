import { useState } from "react";
import { Minus, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import TwoForOneHint from "../TwoForOneHint";
import CartItemOptionsModal from "./CartItemOptionsModal";
import { formatCurrency, formatPrice } from "../../utils/format";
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
  onUpdateOptions?: (lineId: string, newOptions: ProductOption[]) => void;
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
  onUpdateOptions,
}: CardCartProps) {
  const [isCustomizing, setIsCustomizing] = useState(false);
  const unitPrice = lineUnitPrice(product, options);
  const sortedOptions = sortCustomizations(options);
  const canCustomize =
    product.hasOptions !== false ||
    (product.options && product.options.length > 0) ||
    sortedOptions.length > 0;

  return (
    <Card className="p-3 flex min-w-0 gap-3">
      <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-2xl bg-zinc-900">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            width={80}
            height={80}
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
        <div className="flex min-w-0 justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="truncate font-display text-sm font-bold"
                title={product.name}
              >
                {product.name}
              </span>
              {badge ? (
                <span className="shrink-0 inline-flex items-center rounded-full border border-cyan-400/50 bg-cyan-400/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                  {badge}
                </span>
              ) : null}
            </div>
            <div className="text-[11px] leading-relaxed text-white/60">
              {product.description}
            </div>
            {sortedOptions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1 mt-1">
                {sortedOptions.map((option) => (
                  <span
                    key={option.id}
                    className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/80"
                  >
                    {customizationLabel(option)}
                  </span>
                ))}
                {onUpdateOptions && (
                  <button
                    type="button"
                    onClick={() => setIsCustomizing(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-brand/40 bg-brand/10 hover:bg-brand/20 px-2 py-0.5 text-[10px] font-bold text-brand transition-colors cursor-pointer"
                    aria-label={`Editar personalizaciones de ${product.name}`}
                  >
                    <SlidersHorizontal className="w-2.5 h-2.5" aria-hidden="true" />
                    Editar
                  </button>
                )}
              </div>
            ) : (
              onUpdateOptions && canCustomize && (
                <div className="mt-1">
                  <button
                    type="button"
                    onClick={() => setIsCustomizing(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/70 hover:text-white transition-colors cursor-pointer"
                    aria-label={`Personalizar ${product.name}`}
                  >
                    <SlidersHorizontal className="w-2.5 h-2.5 text-brand" aria-hidden="true" />
                    Personalizar
                  </button>
                </div>
              )
            )}
            <div className="text-[11px] font-bold mt-1 text-white tabular-nums">
              {promo.amount > 0 ? (
                <>
                  <span className="line-through text-white/40 mr-1.5">
                    {formatCurrency(unitPrice)}
                  </span>
                  {formatCurrency(
                    Math.max(0, unitPrice - promo.amount / quantity),
                  )}
                </>
              ) : (
                formatCurrency(unitPrice)
              )}
            </div>
          </div>
          <Button
            onClick={() => onRemove(lineId)}
            variant="secondary"
            size="iconSm"
            className="h-8 w-8 bg-transparent border-cream/15 text-cream/70 hover:bg-cream/10 hover:border-error/50 hover:text-error"
            aria-label={`Eliminar ${product.name}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
        <div className="mt-2 flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="flex items-center bg-cream text-ink rounded-full p-1">
            <Button
              onClick={() => onUpdateQuantity(lineId, -1)}
              variant="secondary"
              size="iconSm"
              className="h-7 w-7 bg-transparent border-0 shadow-none hover:bg-ink/10"
              aria-label={`Reducir cantidad de ${product.name}`}
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
            <span className="w-8 text-center font-body text-xs font-bold tabular-nums">
              {quantity}
            </span>
            <Button
              onClick={() => onUpdateQuantity(lineId, 1)}
              disabled={!canIncrease}
              variant="secondary"
              size="iconSm"
              className="h-7 w-7 bg-transparent border-0 shadow-none hover:bg-ink/10"
              aria-label={`Aumentar cantidad de ${product.name}`}
              title={canIncrease ? undefined : "Alcanzaste el stock disponible"}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
          <div className="font-body font-bold text-base text-right">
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
              {formatCurrency(lineTotal - promo.amount)}
            </span>
          </div>
        </div>
        {promoHint && <TwoForOneHint hint={promoHint} className="mt-2" />}
      </div>

      {isCustomizing && onUpdateOptions && (
        <CartItemOptionsModal
          isOpen={isCustomizing}
          onClose={() => setIsCustomizing(false)}
          product={product}
          initialOptions={options}
          onSave={(newOptions) => onUpdateOptions(lineId, newOptions)}
        />
      )}
    </Card>
  );
}
