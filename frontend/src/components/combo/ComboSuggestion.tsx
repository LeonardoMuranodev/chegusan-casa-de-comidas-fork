import { useNavigate } from "react-router-dom";
import { Plus, ShoppingBag } from "lucide-react";
import type { PublicPromotion, PublicPromotionProduct } from "../../types/promotion";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { formatPrice } from "../../utils/format";
import { comboProductToCartProduct } from "../../utils/combo";
import { effectivePercent } from "../../utils/promotion";

type ComboSuggestionProps = {
  promotion: PublicPromotion;
  /** Productos que se listan con botón individual. */
  products: PublicPromotionProduct[];
  /** Productos que agrega el botón "agregar todo" (por defecto, los listados). */
  addAllProducts?: PublicPromotionProduct[];
  addAllLabel?: string;
  title?: string;
};

/**
 * Sugerencia de combo reutilizable: lista los productos que faltan (o los que
 * conforman el combo) con alta individual y un botón para agregarlos todos.
 */
export default function ComboSuggestion({
  promotion,
  products,
  addAllProducts,
  addAllLabel = "Agregar todo el combo",
  title,
}: ComboSuggestionProps) {
  const { addItem, getProductQuantity } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const percent = effectivePercent(promotion);
  const toAddAll = addAllProducts ?? products;
  const remainingFor = (productId: string, stock: number) =>
    stock - getProductQuantity(productId);
  const addAllBlocked = toAddAll.some(
    (product) =>
      !product.isAvailable || remainingFor(product.id, product.stock) < 1,
  );

  const addOne = (product: PublicPromotionProduct) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (product.hasOptions) {
      navigate(`/producto/${product.id}`);
      return;
    }
    if (
      !product.isAvailable ||
      remainingFor(product.id, product.stock) < 1
    )
      return;
    addItem(comboProductToCartProduct(promotion, product));
  };

  const addAll = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const withOptions = toAddAll.find((product) => product.hasOptions);
    if (withOptions) {
      navigate(`/producto/${withOptions.id}`);
      return;
    }
    if (addAllBlocked) return;
    toAddAll.forEach((product) => addItem(comboProductToCartProduct(promotion, product)));
  };

  return (
    <Card className="min-w-0 border-cyan/40 bg-cyan/10 p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display font-bold text-sm text-cream">
          {title ?? `Completá el combo ${promotion.name}`}
        </h3>
        <Badge variant="blue" className="shrink-0">
          {percent}% OFF
        </Badge>
      </div>

      <ul className="mt-3 grid min-w-0 grid-cols-1 gap-2">
        {products.map((product) => {
          const out =
            !product.isAvailable ||
            remainingFor(product.id, product.stock) < 1;
          return (
            <li key={product.id} className="flex min-w-0 items-center gap-3">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center text-[10px] font-bold text-white/30">
                    CG
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-cream">
                  {product.name}
                </div>
                <div className="text-xs tabular-nums text-cream/50">
                  {!product.isAvailable || product.stock < 1
                    ? "Agotado"
                    : out
                      ? "Máximo en carrito"
                      : `$${formatPrice(product.price)}`}
                </div>
              </div>
              <Button
                onClick={() => addOne(product)}
                disabled={out}
                variant="primary"
                size="sm"
                aria-label={`Agregar ${product.name} al carrito`}
              >
                {product.hasOptions ? "Elegir" : "Agregar"}
                {!out && !product.hasOptions ? (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
              </Button>
            </li>
          );
        })}
      </ul>

      {toAddAll.length > 0 && (
        <Button
          onClick={addAll}
          disabled={addAllBlocked}
          variant="primary"
          size="md"
          className="mt-3 w-full min-w-0 whitespace-normal text-xs sm:text-sm"
        >
          <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0">
            {addAllBlocked ? "Combo temporalmente no disponible" : addAllLabel}
          </span>
        </Button>
      )}
    </Card>
  );
}
