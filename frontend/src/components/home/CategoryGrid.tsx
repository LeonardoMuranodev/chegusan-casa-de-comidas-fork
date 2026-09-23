import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useProducts } from "../../services/products";
import Pill from "../ui/Pill";
import { Skeleton } from "../ui/Skeleton";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=500&q=80";

export default function CategoryGrid() {
  const { data, isLoading } = useProducts({});
  const products = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data],
  );

  const topCategories = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; imageUrl: string | null; count: number }
    >();
    products.forEach((p) => {
      if (!p.category) return;
      const key = p.category.id;
      const entry = map.get(key);
      if (entry) entry.count += 1;
      else
        map.set(key, {
          id: p.category.id,
          name: p.category.name,
          imageUrl: p.category.imageUrl ?? null,
          count: 1,
        });
    });
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [products]);

  const showSkeleton = isLoading && topCategories.length === 0;

  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display font-extrabold text-32 tracking-tight">
          Elegí tu antojo
        </h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-6">
        {showSkeleton
          ? Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} variant="categoryGrid" />
            ))
          : topCategories.map((c) => (
              <Link
                key={c.id}
                to="/catalogo"
                className="group bg-cream/8 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-ink p-3 overflow-hidden hover:border-white/15 transition-colors"
              >
                <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-100">
                  <img
                    src={c.imageUrl ?? FALLBACK_IMAGE}
                    alt={c.name}
                    className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                </div>
                <div className="font-display font-bold mt-3">{c.name}</div>
                <div className="text-xs text-white/60 font-semibold">
                  {c.count} {c.count === 1 ? "producto" : "productos"}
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
          <Pill className="mt-4 inline-flex items-center gap-2 w-fit">
            Explorar
            <ArrowRight className="w-3 h-3" />
          </Pill>
        </Link>
      </div>
    </section>
  );
}
