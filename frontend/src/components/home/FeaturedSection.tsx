import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { useProducts } from "../../services/products";
import ProductCard from "../ProductCard";
import { Skeleton } from "../ui/Skeleton";
import ErrorState from "../ui/ErrorState";

export default function FeaturedSection() {
  const { data, isLoading, isError, error, refetch } = useProducts({
    isAvailable: true,
  });
  const products = useMemo(
    () => data?.pages.flatMap((p) => p.data).slice(0, 3) ?? [],
    [data],
  );

  if (isLoading) {
    return (
      <section className="bg-transparent border-y-1.5 border-cream/13">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <h3 className="font-display font-extrabold text-26">
            Los más pedidos
          </h3>
          <div className="grid md:grid-cols-3 gap-6 mt-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} variant="card" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="bg-transparent border-y-1.5 border-cream/13">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <h3 className="font-display font-extrabold text-26">
            Los más pedidos
          </h3>
          <div className="mt-6">
            <ErrorState error={error} onRetry={() => refetch()} />
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="bg-transparent border-y-1.5 border-cream/13">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-26">
            Los más pedidos
          </h3>
        </div>
        <div className="grid md:grid-cols-3 gap-6 mt-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Link
            to="/catalogo"
            className="bg-ink text-white rounded-full px-7 py-3 font-bold inline-flex items-center gap-2 hover:bg-black transition"
          >
            Ver menú completo
            <ShoppingBag className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
