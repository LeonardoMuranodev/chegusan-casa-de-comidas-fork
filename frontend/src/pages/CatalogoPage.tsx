import { useEffect, useMemo, useState } from "react";
import ProductCard from "../components/ProductCard";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ErrorState from "../components/ui/ErrorState";
import { InputSearch } from "../components/ui/InputSearch";
import SectionHeader from "../components/ui/SectionHeader";
import { CatalogSkeleton } from "../components/ui/Skeleton";
import { useProducts } from "../services/products";
import type { CategoryRef } from "../types/product";

function CatalogoPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    string | undefined
  >();

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useProducts({
    isAvailable: true,
    search: debouncedSearch || undefined,
    categoryId: selectedCategory,
  });

  const products = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  const categories = useMemo(() => {
    const map = new Map<string, CategoryRef>();
    products.forEach((product) => {
      if (product.category) map.set(product.category.id, product.category);
    });
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [products]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 w-full">
      <SectionHeader
        level="h1"
        title="Menú"
        subtitle="Explorá el menú y encontrá tu antojo."
      />

      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
        <div className="flex-1 max-w-sm">
          <InputSearch
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto…"
            containerClassName="max-w-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => setSelectedCategory(undefined)}
            variant={selectedCategory === undefined ? "primary" : "secondary"}
            size="sm"
            aria-pressed={selectedCategory === undefined}
          >
            Todas
          </Button>
          {categories.map((category) => (
            <Button
              key={category.id}
              onClick={() =>
                setSelectedCategory((prev) =>
                  prev === category.id ? undefined : category.id,
                )
              }
              variant={
                selectedCategory === category.id ? "primary" : "secondary"
              }
              size="sm"
              aria-pressed={selectedCategory === category.id}
            >
              {category.name}
            </Button>
          ))}
        </div>
      </div>

      {isLoading && <CatalogSkeleton />}

      {isError && (
        <ErrorState
          title="No pudimos cargar el menú"
          error={error}
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && products.length === 0 && (
        <Card className="border-dashed p-10 text-center">
          <div className="font-display font-bold text-xl">
            No hay productos que mostrar
          </div>
          <p className="text-sm text-white/60 mt-1">
            Probá con otro filtro o buscá otro término.
          </p>
        </Card>
      )}

      {!isLoading && !isError && products.length > 0 && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {hasNextPage && (
            <div className="flex justify-center mt-8">
              <Button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                variant="secondary"
                size="md"
                className="px-8 py-3"
              >
                {isFetchingNextPage ? "Cargando…" : "Cargar más"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default CatalogoPage;
