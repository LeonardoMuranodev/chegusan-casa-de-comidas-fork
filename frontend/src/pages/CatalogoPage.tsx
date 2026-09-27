import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ErrorState from "../components/ui/ErrorState";
import { InputSearch } from "../components/ui/InputSearch";
import SectionHeader from "../components/ui/SectionHeader";
import { CatalogSkeleton } from "../components/ui/Skeleton";
import { useProducts } from "../services/products";
import type { CategoryRef } from "../types/product";
import type { PublicPromotion } from "../types/promotion";
import { ChevronLeft } from "lucide-react";

function CatalogoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const promoId = searchParams.get("promo") || undefined;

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

  const allProducts = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  const products = useMemo(() => {
    if (!promoId) return allProducts;
    return allProducts.filter((p) =>
      p.promotions?.some((promo: PublicPromotion) => promo.id === promoId)
    );
  }, [allProducts, promoId]);

  const categories = useMemo(() => {
    const map = new Map<string, CategoryRef>();
    allProducts.forEach((product) => {
      if (product.category) map.set(product.category.id, product.category);
    });
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [allProducts]);

  const promoFilter = useMemo(() => {
    if (!promoId) return null;
    const promo = allProducts
      .flatMap((p) => p.promotions ?? [])
      .find((p: PublicPromotion) => p.id === promoId);
    return promo || null;
  }, [allProducts, promoId]);

  const clearPromoFilter = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("promo");
    setSearchParams(params);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 w-full">
      <SectionHeader
        level="h1"
        title="Menú"
        subtitle="Explorá el menú y encontrá tu antojo."
      />

      {promoFilter && (
        <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl bg-brand/15 border border-brand/40 text-brand animate-slide-in">
          <span className="font-bold text-sm">Filtrando por promoción:</span>
          <span className="px-3 py-1 bg-brand/30 rounded-full text-xs font-bold uppercase">
            {promoFilter.name}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={clearPromoFilter}
            className="ml-auto text-brand hover:bg-brand/20"
            aria-label="Quitar filtro de promoción"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Ver todo el menú
          </Button>
        </div>
      )}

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
