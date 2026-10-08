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
import { lineDiscount } from "../utils/promotion";

function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (product.stock === 0) return;
    // Con personalizaciones hay que elegir tamaño/sabor/extras: vamos al detalle.
    if (product.hasOptions) {
      navigate(`/producto/${product.id}`);
      return;
    }
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  const badge = product.category?.name ?? "Disponible";
  const isDrink = product.category?.name === "Bebidas";
  const promo = lineDiscount(product.price, 1, product.promotions, isDrink);
  const discountedPrice = Math.max(0, product.price - promo.amount);
  const isOutOfStock = product.stock === 0;

  return (
    <article className="group w-full h-full">
      <div className="relative block w-full h-85 rounded-3xl overflow-hidden border-1.5 border-ink transition-colors duration-500 ease-in-out motion-reduce:transition-none">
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
        <PromotionTag promotions={product.promotions} />
        {isOutOfStock && (
          <div className="absolute top-4 right-4 z-10">
            <Badge variant="primary" className="w-fit">
              Sin stock
            </Badge>
          </div>
        )}
        <div className="relative flex flex-col justify-end h-full p-5 text-white">
          <Badge variant="secondary" className="w-fit">
            {badge}
          </Badge>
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
          <div className="mt-4 flex items-center gap-2">
            <Button
              onClick={handleAdd}
              disabled={added || isOutOfStock}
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
                      ? "Sin stock"
                      : "Agregar"}
              </span>
              {!added && !isOutOfStock && !product.hasOptions && (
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
