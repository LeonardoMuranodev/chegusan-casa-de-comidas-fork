import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowRight } from "lucide-react";
import type { Product } from "../types/product";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import PromotionTag from "./PromotionTag";
import { formatPrice } from "../utils/format";
import { effectivePercent, lineDiscount } from "../utils/promotion";
import { combosForProduct, comboProductToCartProduct } from "../utils/combo";

function ProductCard({ product }: { product: Product }) {
  const { addItem, getProductQuantity } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);
  const [addedCombo, setAddedCombo] = useState(false);

  const inCart = getProductQuantity(product.id);
  const remaining = Math.max(0, product.stock - inCart);

  const handleAdd = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (remaining <= 0) return;
    // Con personalizaciones hay que elegir tamaño/sabor/extras: vamos al detalle.
    if (product.hasOptions) {
      navigate(`/producto/${product.id}`);
      return;
    }
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  const combo = combosForProduct(product.promotions)[0];
  const comboProducts = combo?.products ?? [];
  const comboOutOfStock = comboProducts.some((comboProduct) => {
    const available = comboProduct.stock - getProductQuantity(comboProduct.id);
    return !comboProduct.isAvailable || available < 1;
  });

  const handleAddCombo = () => {
    if (!combo || comboOutOfStock) return;
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    // Si algún producto del combo tiene personalizaciones, llevamos al detalle.
    const withOptions = comboProducts.find((comboProduct) => comboProduct.hasOptions);
    if (withOptions) {
      navigate(`/producto/${withOptions.id}`);
      return;
    }
    comboProducts.forEach((comboProduct) =>
      addItem(comboProductToCartProduct(combo, comboProduct)),
    );
    setAddedCombo(true);
    window.setTimeout(() => setAddedCombo(false), 1200);
  };

  const badge = product.category?.name ?? "Disponible";
  const isDrink = product.category?.name === "Bebidas";
  const promo = lineDiscount(product.price, 1, product.promotions, isDrink);
  const discountedPrice = Math.max(0, product.price - promo.amount);
  const isOutOfStock = product.stock === 0;

  return (
    <article className={`group w-full h-full ${isOutOfStock ? "opacity-60 grayscale-[0.35] cursor-not-allowed" : ""}`}>

      <div className="relative block w-full h-full min-h-85 rounded-3xl overflow-hidden border-1.5 border-ink transition-colors duration-500 ease-in-out motion-reduce:transition-none">
        {product.imageUrl ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-in-out motion-reduce:transition-none group-hover:scale-110 motion-reduce:transform-none"
              style={{ backgroundImage: `url('${product.imageUrl}')` }}
            />
            <div className="absolute inset-0 bg-black/15" />
          </>
        ) : (
          <div className="absolute inset-0 bg-linear-to-br from-brand/40 to-zinc-900" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to top, hsl(0 85% 55% / 0.95), hsl(0 85% 55% / 0.70) 22%, transparent 40%)`,
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[52%] bg-linear-to-t from-black/55 via-black/25 to-transparent pointer-events-none" />
        {isOutOfStock && (
          <div className="absolute top-4 right-4 z-10">
            <Badge variant="rose" className="w-fit font-bold shadow-md">
              Agotado
            </Badge>
          </div>
        )}
        <div className="relative flex flex-col justify-end h-full p-5 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="w-fit">
              {badge}
            </Badge>
            <PromotionTag promotions={product.promotions} inline />
          </div>
          <h3
            className="text-22 font-extrabold tracking-tight mt-2 drop-shadow wrap-break-word leading-110"
            style={{ fontFamily: "Syne, sans-serif" }}
          >
            {product.name}
          </h3>
          {product.description && (
            <span className="sr-only">{product.description}</span>
          )}
          <div className="mt-2 flex items-center gap-2">
            {promo.amount > 0 && (
              <Badge variant="emerald" className="w-fit">
                {promo.label}
              </Badge>
            )}
            <Badge variant="primary" className="w-fit">
              <span className="font-bold">${formatPrice(discountedPrice)}</span>
              {promo.amount > 0 && (
                <span className="font-normal line-through opacity-70 ml-1.5">
                  ${formatPrice(product.price)}
                </span>
              )}
            </Badge>
          </div>
          {combo && (
            <div className="mt-2 rounded-2xl border border-cyan/40 bg-black/45 px-3 py-2 backdrop-blur-md">
              <p className="text-[11px] font-semibold leading-snug text-cyan-200">
                Parte del Combo “{combo.name}”: {effectivePercent(combo)}% llevando
                los {comboProducts.length} productos juntos.
              </p>
              <Button
                onClick={handleAddCombo}
                disabled={comboOutOfStock || addedCombo}
                variant="primary"
                size="sm"
                className="mt-2 w-full"
              >
                {comboOutOfStock
                  ? "Combo temporalmente no disponible"
                  : addedCombo
                    ? "Combo agregado ✓"
                    : "Agregar combo completo"}
              </Button>
            </div>
          )}
          <div className="mt-4 flex items-center gap-2">
            <Button
              onClick={handleAdd}
              disabled={added || isOutOfStock || remaining <= 0}
              variant="primary"
              size="md"
              className="flex-1 bg-[hsl(0_85%_55%/0.18)] border-[hsl(0_85%_55%/0.28)] backdrop-blur-md hover:bg-[hsl(0_85%_55%/0.32)] text-white justify-between"
            >
              <span className="text-sm font-bold">
                {product.hasOptions
                  ? "Personalizar"
                  : added
                    ? "Agregado ✓"
                    : isOutOfStock
                      ? "Agotado"
                      : remaining <= 0
                        ? "Máximo en carrito"
                        : "Agregar"}
              </span>
              {!added && !isOutOfStock && remaining > 0 && !product.hasOptions && (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            <Button to={`/producto/${product.id}`} variant="secondary">
              Ver
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
