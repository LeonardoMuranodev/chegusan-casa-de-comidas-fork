import { useEffect, useMemo, useState } from 'react'
import { useProducts } from '../services/products'
import ProductCard from '../components/ProductCard'
import { getErrorMessage } from '../services/api'
import type { CategoryRef } from '../types/product'

function CatalogSkeleton() {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse bg-[rgba(255,251,234,0.06)] rounded-[24px] aspect-[3/4]"
        />
      ))}
    </div>
  )
}

function CatalogoPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>()

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const { data, isLoading, isError, error, hasNextPage, fetchNextPage, isFetchingNextPage, refetch } =
    useProducts({ isAvailable: true, search: debouncedSearch || undefined, categoryId: selectedCategory })

  const products = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data])

  const categories = useMemo(() => {
    const map = new Map<string, CategoryRef>()
    products.forEach((product) => {
      if (product.category) map.set(product.category.id, product.category)
    })
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [products])

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 w-full">
      <h1 className="font-display font-extrabold text-[32px] tracking-tight mb-6">Menú</h1>

      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto…"
            className="w-full h-11 bg-zinc-900 text-cream border-[1.5px] border-[rgba(255,251,234,0.13)] rounded-full px-4 pr-10 text-sm placeholder:text-white/40"
          />
          <svg
            className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 opacity-50"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory(undefined)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedCategory === undefined
                ? 'bg-brand text-white'
                : 'bg-white text-ink border-[1.5px] border-[#1A1A1A] hover:bg-zinc-50'
            }`}
          >
            Todas
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() =>
                setSelectedCategory((prev) => (prev === category.id ? undefined : category.id))
              }
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                selectedCategory === category.id
                  ? 'bg-brand text-white'
                  : 'bg-white text-ink border-[1.5px] border-[#1A1A1A] hover:bg-zinc-50'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <CatalogSkeleton />}

      {isError && (
        <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[24px] border-[1.5px] border-[rgba(255,251,234,0.13)] p-10 text-center">
          <div className="font-display font-bold text-xl mb-2">No pudimos cargar el menú</div>
          <p className="text-sm text-white/60 mb-4">{getErrorMessage(error)}</p>
          <button
            onClick={() => refetch()}
            className="inline-flex bg-brand text-white rounded-full px-6 py-2 text-xs font-bold hover:bg-brand-hover transition"
          >
            Reintentar
          </button>
        </div>
      )}

      {!isLoading && !isError && products.length === 0 && (
        <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[24px] border-[1.5px] border-dashed border-[rgba(255,251,234,0.13)] p-10 text-center">
          <div className="font-display font-bold text-xl">No hay productos que mostrar</div>
          <p className="text-sm text-white/60 mt-1">Probá con otro filtro o buscá otro término.</p>
        </div>
      )}

      {!isLoading && !isError && products.length > 0 && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {hasNextPage && (
            <div className="flex justify-center mt-8">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="bg-white text-ink border-[1.5px] border-[#1A1A1A] rounded-full px-8 py-3 font-bold text-sm hover:bg-zinc-50 transition disabled:opacity-60"
              >
                {isFetchingNextPage ? 'Cargando…' : 'Cargar más'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default CatalogoPage