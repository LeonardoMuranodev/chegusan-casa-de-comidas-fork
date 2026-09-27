import { useEffect, useState } from "react";
import { Check, PackageSearch } from "lucide-react";
import { InputSearch } from "../ui/InputSearch";
import { useProducts } from "../../services/products";
import { getErrorMessage } from "../../services/api";
import { formatPrice } from "../../utils/format";
import type { Product } from "../../types/product";
import ErrorState from "../ui/ErrorState";

interface ProductMultiSelectProps {
  value: string[];
  onChange: (ids: string[]) => void;
  label?: string;
  filter?: (product: Product) => boolean;
}

export default function ProductMultiSelect({
  value,
  onChange,
  label = "Productos incluidos",
  filter,
}: ProductMultiSelectProps) {
  const [search, setSearch] = useState("");
  const {
    data,
    isLoading,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useProducts(search.trim() ? { search: search.trim() } : {}, 100);

  const filtered = (data?.pages.flatMap((page) => page.data) ?? []).filter(
    (product) => (filter ? filter(product) : true),
  );

  useEffect(() => {
    if (!filter) return;
    const loaded = data?.pages.flatMap((page) => page.data) ?? [];
    const kept = value.filter((id) => {
      const product = loaded.find((p) => p.id === id);
      return !product || filter(product);
    });
    if (kept.length !== value.length) {
      onChange(kept);
    }
  }, [filter, data, value]);

  const toggle = (id: string) => {
    onChange(
      value.includes(id) ? value.filter((x) => x !== id) : [...value, id],
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-cream/60 uppercase tracking-wider">
          {label}
        </span>
        {value.length > 0 && (
          <span className="text-xs font-bold text-brand">
            {value.length} seleccionado{value.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <div className="mb-3">
        <InputSearch
          placeholder="Buscar producto..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div
        className="bg-cream/5 border border-cream/13 rounded-2xl overflow-hidden max-h-64 overflow-y-auto"
        style={{ overflowAnchor: "none" }}
      >
        {isLoading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-10 bg-cream/5 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-4">
            <ErrorState
              title="No pudimos cargar los productos"
              message={getErrorMessage(error)}
              onRetry={() => refetch()}
              retryLabel="Reintentar"
            />
          </div>
        ) : !filtered.length ? (
          <div className="p-6 text-center">
            <PackageSearch className="w-8 h-8 mx-auto mb-2 text-cream/30" />
            <p className="text-sm text-cream/40 font-bold">
              No hay productos que coincidan.
            </p>
          </div>
        ) : (
          <>
            {filtered.map((product) => {
              const selected = value.includes(product.id);
              return (
                <div
                  key={product.id}
                  role="checkbox"
                  aria-checked={selected}
                  tabIndex={0}
                  onMouseDown={(e) => {
                    if (e.button === 0) e.preventDefault();
                  }}
                  onClick={() => toggle(product.id)}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault();
                      toggle(product.id);
                    }
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors border-b border-cream/5 last:border-b-0 select-none ${
                    selected ? "bg-brand/10" : "hover:bg-cream/5"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md border grid place-items-center shrink-0 transition-colors ${
                      selected
                        ? "bg-brand border-brand text-white"
                        : "border-cream/30"
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-cream truncate">
                      {product.name}
                    </span>
                    <span className="block text-xs text-cream/40">
                      {product.category?.name ?? "Producto"}
                    </span>
                  </span>
                  <span className="text-sm font-bold text-cream/70">
                    ${formatPrice(product.price)}
                  </span>
                </div>
              );
            })}
            {hasNextPage && (
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="w-full py-3 text-center text-xs font-bold text-cream/50 hover:text-cream hover:bg-cream/5 transition cursor-pointer disabled:opacity-50"
              >
                {isFetchingNextPage ? "Cargando..." : "Cargar más"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
