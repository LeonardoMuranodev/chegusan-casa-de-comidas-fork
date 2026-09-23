import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { useProduct, useProducts } from "../services/products";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { ApiError, getErrorMessage } from "../services/api";
import { formatPrice } from "../utils/format";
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
  const { data: product, isLoading, isError, error } = useProduct(
    isInvalidId ? undefined : id,
  );

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const { data: relatedData } = useProducts({
    isAvailable: true,
    categoryId: product?.categoryId,
  });
  const related = useMemo(() => {
    if (!relatedData || !product) return [];
    const all = relatedData.pages.flatMap((p) => p.data);
    return all.filter((p) => p.id !== product.id).slice(0, 3);
  }, [relatedData, product]);

  const unitPrice = product?.price ?? 0;
  const total = unitPrice * qty;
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
      <div className="max-w-[1280px] mx-auto px-4 py-8 w-full">
        <div className="h-4 w-28 bg-cream/10 rounded-full animate-pulse" />
        <div className="grid lg:grid-cols-2 gap-8 mt-8">
          <div className="h-[340px] sm:h-[440px] rounded-[28px] bg-cream/6 animate-pulse" />
          <div className="space-y-4">
            <div className="h-6 w-32 bg-cream/10 rounded-full animate-pulse" />
            <div className="h-10 w-3/4 bg-cream/10 rounded-2xl animate-pulse" />
            <div className="h-20 bg-cream/6 rounded-2xl animate-pulse" />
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
      <div className="max-w-[1280px] mx-auto px-4 py-10">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 text-xs font-bold text-white/60 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al menú
        </Link>
        <div className="mt-6 bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15 p-10 text-center">
          <div className="font-display font-bold text-xl">
            No pudimos cargar el producto
          </div>
          <p className="text-sm text-white/60 mt-2">
            {isError ? getErrorMessage(error) : "Producto no encontrado."}
          </p>
          <div className="flex justify-center gap-3 mt-4">
            <Link
              to="/catalogo"
              className="inline-flex bg-white text-ink rounded-full px-6 py-2.5 text-sm font-bold border-1.5 border-ink hover:bg-zinc-50 transition"
            >
              Volver al menú
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full">
      {/* breadcrumb */}
      <div className="max-w-[1280px] mx-auto px-4 pt-6">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 text-xs font-bold text-white/60 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al menú
        </Link>
      </div>

      {/* detalle */}
      <section className="max-w-[1280px] mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* imagen */}
          <div
            className="relative w-full h-[340px] sm:h-[440px] rounded-[28px] overflow-hidden border-[1.5px] border-ink"
            style={{ ["--theme-color" as string]: theme }}
          >
            {product.imageUrl ? (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url('${product.imageUrl}')` }}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to top, hsl(var(--theme-color) / 0.55), transparent 45%)`,
                  }}
                />
              </>
            ) : (
              <div className="absolute inset-0 bg-linear-to-br from-brand/40 to-zinc-900" />
            )}
            {/* badge categoría / disponibilidad */}
            {product.category?.name && (
              <span className="absolute top-4 left-4 inline-flex bg-white text-ink rounded-full px-3 py-1 text-[11px] font-bold border border-black/5">
                {product.category.name}
              </span>
            )}
            {!product.isAvailable && (
              <span className="absolute top-4 right-4 inline-flex bg-ink text-white rounded-full px-3 py-1 text-[11px] font-bold">
                No disponible
              </span>
            )}
          </div>

          {/* info */}
          <div className="flex flex-col gap-5">
            <div>
              {product.category?.name && (
                <span className="inline-flex bg-[#FFF2D8] text-brand rounded-full px-3 py-1 text-[11px] font-bold">
                  {product.category.name}
                </span>
              )}
              <h1 className="font-display font-extrabold text-[32px] sm:text-[40px] tracking-tight mt-3 leading-90">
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
              <span className="font-body font-extrabold text-3xl">
                AR$ {formatPrice(unitPrice)}
              </span>
            </div>

            {/* qty + agregar */}
            <div className="flex items-center justify-between gap-4 mt-2">
              <div className="flex items-center bg-white text-ink rounded-full p-1 border-[1.5px] border-ink shrink-0">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 rounded-full bg-zinc-50 shadow-sm grid place-items-center hover:bg-zinc-100 transition"
                  aria-label="Reducir cantidad"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-body font-bold text-lg">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-10 rounded-full bg-zinc-50 shadow-sm grid place-items-center hover:bg-zinc-100 transition"
                  aria-label="Aumentar cantidad"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={!product.isAvailable}
                className="flex-1 h-14 inline-flex items-center justify-center gap-2 bg-brand text-white rounded-full font-bold text-sm hover:bg-brand-hover transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                {added ? "Agregado ✓" : "Agregar"} · AR$ {formatPrice(total)}
              </button>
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
        <section className="max-w-[1280px] mx-auto px-4 pb-10">
          <h3 className="font-display font-bold text-lg">Te puede tentar</h3>
          <div className="grid sm:grid-cols-3 gap-4 mt-3">
            {related.map((p) => (
              <Link
                key={p.id}
                to={`/producto/${p.id}`}
                className="group bg-cream/8 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-ink p-3 overflow-hidden hover:border-white/15 transition-colors flex gap-3"
              >
                {p.imageUrl ? (
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-100 shrink-0">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-zinc-900 grid place-items-center text-white/40 font-display font-bold shrink-0">
                    CG
                  </div>
                )}
                <div className="min-w-0 flex flex-col justify-center">
                  <div className="font-display font-bold leading-tight line-clamp-1">
                    {p.name}
                  </div>
                  <div className="text-xs text-white/60 font-semibold">
                    Desde AR$ {formatPrice(p.price)}
                  </div>
                  <span className="inline-flex mt-1.5 bg-white text-ink rounded-full px-2.5 py-1 text-[11px] font-bold w-fit items-center gap-1 border border-ink/10">
                    Ver <ArrowRight className="w-3 h-3" />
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
