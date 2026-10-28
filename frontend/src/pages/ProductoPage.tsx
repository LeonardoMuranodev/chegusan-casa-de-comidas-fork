import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Breadcrumb from "../components/ui/Breadcrumb";
import PromotionTag from "../components/PromotionTag";
import TwoForOneHint from "../components/TwoForOneHint";
import RelatedProductCard from "../components/producto/RelatedProductCard";
import ProductOptionsSelector from "../components/producto/ProductOptionsSelector";
import ComboSuggestion from "../components/combo/ComboSuggestion";
import ErrorState from "../components/ui/ErrorState";
import { ProductDetailSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { ApiError } from "../services/api";
import { isUuid, isValidationIdError } from "../utils/uuid";
import { useProduct, useProducts } from "../services/products";
import { formatPrice } from "../utils/format";
import { lineDiscount, twoForOneHint } from "../utils/promotion";
import { combosForProduct } from "../utils/combo";
import NotFoundPage from "./NotFoundPage";

export default function ProductoPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem, getProductQuantity } = useCart();
  const { isAuthenticated } = useAuth();
  const isInvalidId = Boolean(id && !isUuid(id));
  const {
    data: product,
    isLoading,
    isError,
    error,
  } = useProduct(isInvalidId ? undefined : id);

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { data: relatedData } = useProducts({
    isAvailable: true,
    categoryId: product?.categoryId,
  });

  const availableOptions = useMemo(
    () => (product?.options ?? []).filter((option) => option.isAvailable),
    [product],
  );
  const sizes = useMemo(
    () => availableOptions.filter((option) => option.type === "size"),
    [availableOptions],
  );
  const flavors = useMemo(
    () => availableOptions.filter((option) => option.type === "flavor"),
    [availableOptions],
  );

  // Si sólo hay un tamaño o un sabor posible, lo preseleccionamos (como hace
  // el backend: con una única opción elegirla es obligatorio igual).
  useEffect(() => {
    if (!product) return;
    const initial: string[] = [];
    if (sizes.length === 1) initial.push(sizes[0].id);
    if (flavors.length === 1) initial.push(flavors[0].id);
    setSelectedIds(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, sizes.length, flavors.length]);

  const selectedOptions = useMemo(
    () => availableOptions.filter((option) => selectedIds.includes(option.id)),
    [availableOptions, selectedIds],
  );
  const missingSize = sizes.length > 0 && !selectedOptions.some((o) => o.type === "size");
  const missingFlavor =
    flavors.length > 0 && !selectedOptions.some((o) => o.type === "flavor");
  const needsSelection = missingSize || missingFlavor;

  const related = useMemo(() => {
    if (!relatedData || !product) return [];
    const all = relatedData.pages.flatMap((page) => page.data);
    return all
      .filter((relatedProduct) => relatedProduct.id !== product.id)
      .slice(0, 3);
  }, [relatedData, product]);

  const basePrice = product?.price ?? 0;
  const optionsDelta = selectedOptions.reduce(
    (sum, option) => sum + Number(option.priceDelta),
    0,
  );
  const unitPrice = basePrice + optionsDelta;
  const total = unitPrice * qty;
  const isOutOfStock = product?.stock === 0;
  const inCart = product ? getProductQuantity(product.id) : 0;
  const remaining = product ? Math.max(0, product.stock - inCart) : 0;
  const isDrink = product?.category?.name === "Bebidas";
  // La promo se calcula sobre el precio base: el recargo por personalización
  // no participa del descuento (igual que en el backend).
  const promo = lineDiscount(basePrice, qty, product?.promotions, isDrink);
  const twoForOne = twoForOneHint(basePrice, qty, product?.promotions, isDrink);
  const discountedTotal = Math.max(0, total - promo.amount);
  const discountedUnit = Math.max(0, unitPrice - promo.amount / qty);
  const theme =
    product?.category?.name === "Combos" ? "45 100% 50%" : "0 85% 55%";
  const combo = combosForProduct(product?.promotions)[0];
  const comboOthers = (combo?.products ?? []).filter(
    (comboProduct) => comboProduct.id !== product?.id,
  );

  // Si el stock disponible (o lo que ya hay en el carrito) baja, ajustamos la
  // cantidad seleccionada para no ofrecer más de lo posible.
  useEffect(() => {
    setQty((current) => Math.min(current, Math.max(1, remaining)));
  }, [remaining]);

  const handleAdd = () => {
    if (!product) return;
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (needsSelection) return;
    if (remaining <= 0 || qty > remaining) return;
    addItem(product, qty, selectedOptions);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  if (isInvalidId) {
    return <NotFoundPage />;
  }

  if (isLoading) {
    return <ProductDetailSkeleton />;
  }

  const isNotFound =
    (isError &&
      error instanceof ApiError &&
      (error.status === 404 ||
        error.code.includes("NOT_FOUND") ||
        (error.status === 400 && isValidationIdError(error)))) ||
    (!isLoading && !isError && !product);

  if (isNotFound) {
    return <NotFoundPage />;
  }

  if (isError || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
        <Breadcrumb items={[{ label: "Menú", to: "/catalogo" }]} />
        <div className="mt-6">
          <ErrorState
            title="No pudimos cargar el producto"
            error={isError ? error : undefined}
            message={isError ? undefined : "Producto no encontrado."}
            actionTo="/catalogo"
            actionLabel="Volver al menú"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      {/* breadcrumb */}
      <Breadcrumb
        items={[{ label: "Menú", to: "/catalogo" }, { label: product.name }]}
      />

      {/* detalle */}
      <section>
        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* imagen */}
          <div
            className="relative w-full h-85 sm:h-110 rounded-28 overflow-hidden border-1.5 border-ink"
            style={{ ["--theme-color" as string]: theme }}
          >
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                width={800}
                height={600}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-linear-to-br from-brand/40 to-zinc-900" />
            )}
            <PromotionTag promotions={product.promotions} />
            {/* badge categoría / disponibilidad */}
            {(!product.isAvailable || isOutOfStock) && (
              <Badge
                variant={isOutOfStock ? "primary" : "gray"}
                className="absolute top-4 right-4"
              >
                {isOutOfStock ? "Sin stock" : "No disponible"}
              </Badge>
            )}
          </div>

          {/* info */}
          <div className="flex flex-col gap-5">
            <div>
              {product.category?.name && (
                <Badge variant="secondary">{product.category.name}</Badge>
              )}
              <h1 className="font-display font-extrabold text-[32px] sm:text-[40px] text-balance tracking-tight mt-3 leading-90">
                {product.name}
              </h1>
              {product.description && (
                <p className="text-sm text-white/60 mt-3 leading-relaxed">
                  {product.description}
                </p>
              )}
              {!product.description && (
                <p className="text-sm text-white/60 mt-3 leading-relaxed">
                  Preparado al momento con ingredientes frescos. Sabor callejero
                  de Palermo, listo para tu pedido.
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              {promo.amount > 0 && (
                <span className="line-through text-white/40 font-body font-semibold text-xl">
                  AR$ {formatPrice(unitPrice)}
                </span>
              )}
              <span className="font-body font-extrabold text-3xl">
                AR$ {formatPrice(discountedUnit)}
              </span>
              {promo.amount > 0 && promo.label && (
                <Badge variant="emerald">{promo.label}</Badge>
              )}
            </div>

            {twoForOne && qty < remaining && (
              <TwoForOneHint hint={twoForOne} className="mt-3" />
            )}

            {availableOptions.length > 0 && (
              <ProductOptionsSelector
                options={product.options ?? []}
                selectedIds={selectedIds}
                onChange={setSelectedIds}
              />
            )}
            {needsSelection && (
              <p className="text-xs text-brand font-semibold">
                Elegí{missingSize ? " un tamaño" : ""}
                {missingSize && missingFlavor ? " y" : ""}
                {missingFlavor ? " un sabor" : ""} para continuar.
              </p>
            )}

            {/* qty + agregar */}
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center bg-brand text-white rounded-full p-1 border-1.5 border-brand shrink-0">
                <Button
                  type="button"
                  onClick={() =>
                    setQty((quantity) => Math.max(1, quantity - 1))
                  }
                  variant="primary"
                  size="icon"
                  aria-label="Reducir cantidad"
                >
                  <Minus className="w-5 h-5" strokeWidth={2.5} />
                </Button>
                <span className="w-12 text-center font-body font-bold text-lg tabular-nums">
                  {qty}
                </span>
                <Button
                  type="button"
                  onClick={() =>
                    setQty((quantity) => Math.min(Math.max(1, remaining), quantity + 1))
                  }
                  disabled={qty >= remaining}
                  variant="primary"
                  size="icon"
                  aria-label="Aumentar cantidad"
                >
                  <Plus className="w-5 h-5" strokeWidth={2.5} />
                </Button>
              </div>

              <Button
                onClick={handleAdd}
                disabled={
                  !product.isAvailable ||
                  isOutOfStock ||
                  needsSelection ||
                  remaining <= 0
                }
                variant="primary"
                size="lg"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                {added
                  ? "Agregado ✓"
                  : remaining <= 0
                    ? "Máximo en carrito"
                    : "Agregar"}{" "}
                · AR${" "}
                {formatPrice(discountedTotal)}
              </Button>
            </div>

            {isOutOfStock && (
              <p className="text-xs text-white/50 text-center">
                Este producto se agotó por ahora. Volvé pronto.
              </p>
            )}
            {!product.isAvailable && !isOutOfStock && (
              <p className="text-xs text-white/50 text-center">
                Este producto no está disponible por el momento.
              </p>
            )}
            {!isOutOfStock && product.isAvailable && remaining <= 0 && (
              <p className="text-xs text-white/50 text-center">
                Ya tenés en el carrito el máximo disponible de este producto.
              </p>
            )}

            {combo && comboOthers.length > 0 && (
              <ComboSuggestion
                promotion={combo}
                products={comboOthers}
                addAllProducts={combo.products}
                addAllLabel="Agregar combo completo"
                title={`Completá el combo ${combo.name}`}
              />
            )}
          </div>
        </div>
      </section>

      {/* te puede tentar */}
      {related.length > 0 && (
        <section className="mt-8">
          <h3 className="font-display font-bold text-lg">Te puede tentar</h3>
          <div className="grid sm:grid-cols-3 gap-4 mt-3">
            {related.map((relatedProduct) => (
              <RelatedProductCard
                key={relatedProduct.id}
                product={relatedProduct}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
