import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useProducts } from "../../services/products";
import ProductCard from "../ProductCard";
import Button from "../ui/Button";
import SectionHeader from "../ui/SectionHeader";
import { Skeleton } from "../ui/Skeleton";
import ErrorState from "../ui/ErrorState";

export default function FeaturedSection() {
  const { data, isLoading, isError, error, refetch } = useProducts({
    isAvailable: true,
    isFeatured: true,
  });
  const products = useMemo(
    () => data?.pages.flatMap((page) => page.data).slice(0, 3) ?? [],
    [data],
  );

  if (isLoading) {
    return (
      <section className="bg-transparent border-y-1.5 border-cream/13">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
          <SectionHeader
            title="Los más destacados"
            subtitle="Los favoritos del barrio."
            level="h2"
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} variant="card" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="bg-transparent border-y-1.5 border-cream/13">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
          <SectionHeader
            title="Los más destacados"
            subtitle="Los favoritos del barrio."
            level="h2"
          />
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
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <SectionHeader
          title="Los más destacados"
          subtitle="Los favoritos del barrio."
          level="h2"
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
          <Link
            to="/catalogo"
            aria-label="Ver todo el menú"
            className="bg-ink text-white rounded-3xl p-5 hidden sm:flex lg:hidden flex-col justify-between hover:bg-black transition min-h-45 lg:min-h-50 border-1.5 border-ink"
          >
            <div className="font-display font-extrabold text-xl leading-tight tracking-tight">
              Ver todo
              <br />
              el menú
            </div>
            <span className="font-bold rounded-full px-3 py-1 text-xs tabular-nums bg-white text-ink border border-white mt-4 inline-flex items-center gap-2 w-fit">
              Explorar
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </span>
          </Link>
        </div>
        <div className="mt-8 flex justify-center">
          <Button to="/catalogo" variant="primary">
            Ver menú completo
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
