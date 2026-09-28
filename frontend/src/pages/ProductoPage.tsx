import { useMemo, useState } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Breadcrumb from "../components/ui/Breadcrumb";
import PromotionTag from "../components/PromotionTag";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { ApiError, getErrorMessage } from "../services/api";
import { useProduct, useProducts } from "../services/products";
import { formatPrice } from "../utils/format";
import { lineDiscount } from "../utils/promotion";
import NotFoundPage from "./NotFoundPage";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidationIdError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  if (err.code !== "VALIDATION_ERROR") return false;
  return err.issues?.some((i: { field: string }) => i.field === "id") ?? false;
}

export default function ProductoPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const isInvalidId = Boolean(id && !UUID_RE.test(id));
  const {
    data: product,
    isLoading,
    isError,
    error,
  } = useProduct(isInvalidId ? undefined : id);

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const { data: relatedData } = useProducts({
    isAvailable: true,
    categoryId: product?.categoryId,
  });
  const related = useMemo(() => {
    if (!relatedData || !product) return [];
    const all = relatedData.pages.flatMap((page) => page.data);
    return all.filter((relatedProduct) => relatedProduct.id !== product.id).slice(0, 3);
  }, [relatedData, product]);

  const unitPrice = product?.price ?? 0;
  const total = unitPrice * qty;
  const isDrink = product?.category?.name === "Bebidas";
  const promo = lineDiscount(unitPrice, qty, product?.promotions, isDrink);
  const discountedTotal = Math.max(0, total - promo.amount);
  const discountedUnit = Math.max(0, unitPrice - promo.amount / qty);
  const theme =
    product?.category?.name === "Combos" ? "45 100% 50%" : "0 85% 55%";

  const handleAdd = () => {
    if (!product) return;
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    // El carrito guarda producto base; extras se reflejan en cantidad*precio visual.
    // Si querés extras reales, expandir a product + extras. Por ahora agregamos qty.
    addItem(product, qty);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  if (isInvalidId) {
    return <NotFoundPage />;
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
        <div className="h-4 w-28 bg-cream/10 rounded-full animate-pulse motion-reduce:animate-none" />
        <div className="grid lg:grid-cols-2 gap-8 mt-8">
          <div className="h-85 sm:h-110 rounded-28 bg-cream/6 animate-pulse motion-reduce:animate-none" />
          <div className="space-y-4">
            <div className="h-6 w-32 bg-cream/10 rounded-full animate-pulse motion-reduce:animate-none" />
            <div className="h-10 w-3/4 bg-cream/10 rounded-2xl animate-pulse motion-reduce:animate-none" />
            <div className="h-20 bg-cream/6 rounded-2xl animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    );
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
        <div className="mt-6 bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15 p-10 text-center">
          <div className="font-display font-bold text-xl">
            No pudimos cargar el producto
          </div>
          <p role="alert" className="text-sm text-white/60 mt-2">
            {isError ? getErrorMessage(error) : "Producto no encontrado."}
          </p>
          <div className="flex justify-center gap-3 mt-4">
            <Button to="/catalogo" variant="link" className="uppercase">
              Volver al menú
            </Button>
          </div>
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
              <>
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  width={800}
                  height={600}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  aria-hidden="true"
                  style={{
                    background: `linear-gradient(to top, hsl(var(--theme-color) / 0.55), transparent 45%)`,
                  }}
                />
              </>
            ) : (
              <div className="absolute inset-0 bg-linear-to-br from-brand/40 to-zinc-900" />
            )}
            <PromotionTag promotions={product.promotions} />
            {/* badge categoría / disponibilidad */}
            {!product.isAvailable && (
              <Badge variant="gray" className="absolute top-4 right-4">
                No disponible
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

            {/* qty + agregar */}
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center bg-brand text-white rounded-full p-1 border-1.5 border-brand shrink-0">
                <Button
                  type="button"
                  onClick={() => setQty((quantity) => Math.max(1, quantity - 1))}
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
                  onClick={() => setQty((quantity) => quantity + 1)}
                  variant="primary"
                  size="icon"
                  aria-label="Aumentar cantidad"
                >
                  <Plus className="w-5 h-5" strokeWidth={2.5} />
                </Button>
              </div>

              <Button
                onClick={handleAdd}
                disabled={!product.isAvailable}
                variant="primary"
                size="lg"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                {added ? "Agregado ✓" : "Agregar"} · AR$ {formatPrice(discountedTotal)}
              </Button>
            </div>

            {!product.isAvailable && (
              <p className="text-xs text-white/50 text-center">
                Este producto no está disponible por el momento.
              </p>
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
              <Link
                key={relatedProduct.id}
                to={`/producto/${relatedProduct.id}`}
                className="group bg-cream/8 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-ink p-3 overflow-hidden hover:border-white/15 transition-colors flex gap-3"
              >
                {relatedProduct.imageUrl ? (
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-100 shrink-0">
                    <img
                      src={relatedProduct.imageUrl}
                      alt={relatedProduct.name}
                      width={80}
                      height={80}
                      className="w-full h-full object-cover transition duration-500 motion-reduce:transition-none group-hover:scale-[1.04] motion-reduce:transform-none"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-zinc-900 grid place-items-center text-white/40 font-display font-bold shrink-0">
                    CG
                  </div>
                )}
                <div className="min-w-0 flex flex-col justify-center">
                  <div className="font-display font-bold leading-tight line-clamp-1" title={relatedProduct.name}>
                    {relatedProduct.name}
                  </div>
                  <div className="text-xs text-white/60 font-semibold">
                    AR$ {formatPrice(relatedProduct.price)}
                  </div>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 w-fit rounded-full font-bold text-center inline-flex items-center justify-center gap-2 bg-white text-ink border-1.5 border-white px-4 py-2 text-xs group-hover:bg-zinc-200 transition-colors"
                  >
                    Ver <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}




