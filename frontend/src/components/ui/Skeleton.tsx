import { twMerge } from "tailwind-merge";

type Variant =
  | "page"
  | "card"
  | "catalogGrid"
  | "categoryGrid"
  | "stats"
  | "detailImage";

const variantMap: Record<Variant, string> = {
  page: "h-64",
  card: "h-85",
  catalogGrid: "h-85",
  categoryGrid: "h-45",
  stats: "h-6",
  detailImage: "h-[340px] sm:h-[440px] rounded-[28px]",
};

export function Skeleton({
  variant = "card",
  className,
}: {
  variant?: Variant;
  className?: string;
}) {
  return (
    <div
      className={twMerge(
        "animate-pulse motion-reduce:animate-none bg-cream/6",
        variantMap[variant],
        variant === "detailImage" ? "" : "rounded-3xl",
        className,
      )}
    />
  );
}

export function CatalogSkeleton() {
  return (
    <div role="status" aria-label="Cargandoâ€¦" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} variant="catalogGrid" />
      ))}
    </div>
  );
}

export function CategoryGridSkeleton() {
  return (
    <div role="status" aria-label="Cargandoâ€¦" className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} variant="categoryGrid" />
      ))}
    </div>
  );
}

export function StatsSkeleton() {
  return (
    <div role="status" aria-label="Cargandoâ€¦" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
      {[1, 2, 3, 4].map((index) => (
        <div
          key={index}
          className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4 animate-pulse motion-reduce:animate-none"
        >
          <div className="h-3 w-24 bg-cream/20 rounded" />
          <div className="h-6 w-16 bg-cream/20 rounded mt-2" />
        </div>
      ))}
    </div>
  );
}

export function PageLoaderSkeleton() {
  return (
    <div role="status" aria-label="Cargandoâ€¦" className="max-w-7xl mx-auto px-4 sm:px-8 py-8"><Skeleton variant="page" />
    </div>
  );
}

