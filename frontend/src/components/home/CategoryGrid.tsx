import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { usePublicCategories } from "../../services/categories";
import Badge from "../ui/Badge";
import SectionHeader from "../ui/SectionHeader";
import { Skeleton } from "../ui/Skeleton";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=500&q=80";

export default function CategoryGrid() {
  const { data, isLoading } = usePublicCategories({
    isActive: true,
    limit: 100,
  });
  const categories = useMemo(() => data?.data ?? [], [data]);

  const topCategories = useMemo(
    () =>
      categories
        .map((category) => ({
          id: category.id,
          name: category.name,
          imageUrl: category.imageUrl,
          count: category.productCount ?? 0,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    [categories],
  );

  const showSkeleton = isLoading && topCategories.length === 0;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
      <SectionHeader
        title="Elegí tu antojo"
        subtitle="Explorá el menú por categoría."
        level="h2"
      />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-6">
        {showSkeleton
          ? Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} variant="categoryGrid" />
            ))
          : topCategories.map((category) => (
              <Link
                key={category.id}
                to={`/catalogo?categoria=${category.id}`}
                className="group bg-cream/8 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-ink p-3 overflow-hidden hover:border-white/15 transition-colors"
              >
                <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-100">
                  <img
                    src={category.imageUrl ?? FALLBACK_IMAGE}
                    alt={category.name}
                    className="w-full h-full object-cover transition duration-500 motion-reduce:transition-none group-hover:scale-[1.04] motion-reduce:transform-none"
                    loading="lazy"
                  />
                </div>
                <div className="font-display font-bold mt-3">
                  {category.name}
                </div>
                <div className="text-xs text-white/60 font-semibold">
                  {category.count}{" "}
                  {category.count === 1 ? "producto" : "productos"}
                </div>
              </Link>
            ))}
        <Link
          to="/catalogo"
          className="bg-ink text-white rounded-3xl p-5 flex flex-col justify-between hover:bg-black transition min-h-45 lg:min-h-50 border-1.5 border-ink"
        >
          <div className="font-display font-bold text-lg leading-tight">
            Ver todo
            <br />
            el menú
          </div>
          <Badge
            variant="secondary"
            className="mt-4 inline-flex items-center gap-2 w-fit"
          >
            Explorar
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </Badge>
        </Link>
      </div>
    </section>
  );
}
