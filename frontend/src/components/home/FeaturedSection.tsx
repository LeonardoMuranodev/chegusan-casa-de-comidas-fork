import { useMemo } from "react";
import { ShoppingBag } from "lucide-react";
import { useProducts } from "../../services/products";
import ProductCard from "../ProductCard";
import Button from "../ui/Button";
import SectionHeader from "../ui/SectionHeader";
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
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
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
        <SectionHeader
          title="Los más pedidos"
          subtitle="Los favoritos del barrio."
        />
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Button to="/catalogo" variant="primary">
            Ver menú completo
            <ShoppingBag className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
