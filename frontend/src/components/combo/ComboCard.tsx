import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import type { Product } from "../../types/product";
import type { PublicPromotion, PublicPromotionProduct } from "../../types/promotion";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { formatPrice } from "../../utils/format";
import { effectivePercent } from "../../utils/promotion";

/**
 * Los combos llegan como productos "livianos" dentro de la promo. Para poder
 * cargarlos al carrito (que espera un Product) los completamos y les adjuntamos
 * la propia promo, así el carrito detecta el combo y calcula su descuento.
 */
function comboProductToProduct(
  product: PublicPromotionProduct,
  promotion: PublicPromotion,
): Product {
  return {
    id: product.id,
    categoryId: "",
    name: product.name,
    description: null,
    price: product.price,
    imageUrl: product.imageUrl ?? "",
    stock: product.stock,
    isAvailable: product.isAvailable,
    isFeatured: false,
    createdAt: "",
    updatedAt: "",
    hasOptions: product.hasOptions,
    promotions: [promotion],
  };
}

export default function ComboCard({ promotion }: { promotion: PublicPromotion }) {
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);

  const products = promotion.products ?? [];
  const percent = effectivePercent(promotion);
  const subtotal = products.reduce((sum, product) => sum + product.price, 0);
  const totalPrice = Math.round(subtotal * (100 - percent)) / 100;
  const outOfStock = products.some(
    (product) => !product.isAvailable || product.stock < 1,
  );
  const needsCustomization = products.some((product) => product.hasOptions);

  const handleAdd = () => {
    if (outOfStock) return;
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    // Con personalizaciones hay que elegir tamaño/sabor/extras: llevamos al detalle.
    const withOptions = products.find((product) => product.hasOptions);
    if (withOptions) {
      navigate(`/producto/${withOptions.id}`);
      return;
    }
    products.forEach((product) => addItem(comboProductToProduct(product, promotion)));
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  const buttonLabel = outOfStock
    ? "Sin stock"
    : added
      ? "Agregado ✓"
      : needsCustomization
        ? "Armar combo"
        : "Agregar combo";

  return (
    <Card className="flex flex-col h-full gap-4">
      {promotion.imageUrl ? (
        <div className="-mx-5 -mt-5 mb-1 h-36 overflow-hidden rounded-t-3xl">
          <img
            src={promotion.imageUrl}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-bold text-lg leading-tight break-words">
            {promotion.name}
          </h3>
          {promotion.description ? (
            <p className="mt-1 line-clamp-2 text-xs text-cream/60">
              {promotion.description}
            </p>
          ) : null}
        </div>
        <Badge variant="blue" className="shrink-0">
          {percent}% OFF
        </Badge>
      </div>

      <ul className="grid gap-2">
        {products.map((product) => (
          <li key={product.id} className="flex items-center gap-3">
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
            <span className="min-w-0 flex-1 truncate text-sm">{product.name}</span>
            {!product.isAvailable || product.stock < 1 ? (
              <span className="text-[11px] font-bold text-rose-300">Sin stock</span>
            ) : (
              <span className="text-xs tabular-nums text-cream/50">
                ${formatPrice(product.price)}
              </span>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-cream/10 pt-3">
        <div className="min-w-0">
          <div className="text-xs text-cream/50">
            {products.length} productos
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-body text-xl font-extrabold tabular-nums text-emerald-400">
              ${formatPrice(totalPrice)}
            </span>
            <span className="text-xs tabular-nums text-cream/40 line-through">
              ${formatPrice(subtotal)}
            </span>
          </div>
        </div>
        <Button
          onClick={handleAdd}
          disabled={outOfStock || added}
          variant="primary"
          size="md"
          aria-label={`Agregar combo ${promotion.name} al carrito`}
        >
          {buttonLabel}
          {!outOfStock && !added && !needsCustomization ? (
            <Plus className="h-4 w-4" aria-hidden="true" />
          ) : null}
        </Button>
      </div>
    </Card>
  );
}
