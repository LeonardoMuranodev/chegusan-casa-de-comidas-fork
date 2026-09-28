import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ErrorState from "../components/ui/ErrorState";
import { InputSearch } from "../components/ui/InputSearch";
import { InputSelect } from "../components/ui/InputSelect";
import SectionHeader from "../components/ui/SectionHeader";
import { CatalogSkeleton } from "../components/ui/Skeleton";
import { useProducts } from "../services/products";
import { usePublicCategories } from "../services/categories";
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
  >(() => searchParams.get("categoria") ?? undefined);

  // Mantiene la URL sincronizada al cambiar el filtro por botones.
  const selectCategory = (id: string | undefined) => {
    setSelectedCategory(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set("categoria", id);
    else next.delete("categoria");
    setSearchParams(next, { replace: true });
  };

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

  // Categorías desde el endpoint (activas, orden alfabético del backend).
  // Incluye las que aún no tienen productos.
  const { data: categoriesData } = usePublicCategories({
    isActive: true,
    limit: 100,
  });

  const categories: CategoryRef[] = useMemo(
    () =>
      (categoriesData?.data ?? []).map((category) => ({
        id: category.id,
        name: category.name,
        imageUrl: category.imageUrl,
      })),
    [categoriesData],
  );

  const products = useMemo(() => {
    if (!promoId) return allProducts;
    return allProducts.filter((product) =>
      product.promotions?.some((promo: PublicPromotion) => promo.id === promoId)
    );
  }, [allProducts, promoId]);

  const promoFilter = useMemo(() => {
    if (!promoId) return null;
    const promo = allProducts
      .flatMap((pageProduct) => pageProduct.promotions ?? [])
      .find((pagePromo: PublicPromotion) => pagePromo.id === promoId);
    return promo || null;
  }, [allProducts, promoId]);

  const clearPromoFilter = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("promo");
    setSearchParams(params);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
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
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar producto…"
            aria-label="Buscar producto"
          />
        </div>

        <div className="grid gap-2 w-full sm:w-auto sm:min-w-[215px]">
          <InputSelect
            value={selectedCategory ?? ""}
            onChange={(value) => selectCategory(value || undefined)}
            aria-label="Filtrar por categoría"
            options={[
              { value: "", label: "Todas las categorías" },
              ...categories.map((category) => ({ value: category.id, label: category.name })),
            ]}
            placeholder="Todas las categorías"
            size="sm"
          />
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
          <div role="status" className="font-display font-bold text-xl">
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
