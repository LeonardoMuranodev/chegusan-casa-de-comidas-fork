import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useProducts } from '../../services/products'
import { getErrorMessage } from '../../services/api'
import ProductCard from '../ProductCard'

export default function FeaturedSection() {
  const { data, isLoading, isError, error, refetch } = useProducts({ isAvailable: true })
  const products = useMemo(() => data?.pages.flatMap((p) => p.data).slice(0, 3) ?? [], [data])

  if (isLoading) {
    return (
      <section className="bg-transparent border-y-[1.5px] border-[rgba(255,251,234,0.13)]">
        <div className="max-w-[1280px] mx-auto px-4 py-10">
          <h3 className="font-display font-extrabold text-[26px]">Los más pedidos</h3>
          <div className="grid md:grid-cols-3 gap-6 mt-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-[rgba(255,251,234,0.06)] rounded-[24px] h-[340px]" />
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (isError) {
    return (
      <section className="bg-transparent border-y-[1.5px] border-[rgba(255,251,234,0.13)]">
        <div className="max-w-[1280px] mx-auto px-4 py-10">
          <h3 className="font-display font-extrabold text-[26px]">Los más pedidos</h3>
          <div className="bg-[rgba(255,251,234,0.08)] rounded-[24px] p-6 text-center mt-6">
            <p className="text-sm text-white/60">{getErrorMessage(error)}</p>
            <button onClick={() => refetch()} className="mt-3 inline-flex bg-brand text-white rounded-full px-6 py-2 text-xs font-bold">
              Reintentar
            </button>
          </div>
        </div>
      </section>
    )
  }

  if (products.length === 0) return null

  return (
    <section className="bg-transparent border-y-[1.5px] border-[rgba(255,251,234,0.13)]">
      <div className="max-w-[1280px] mx-auto px-4 py-10">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-[26px]">Los más pedidos</h3>
        </div>
        <div className="grid md:grid-cols-3 gap-6 mt-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Link to="/catalogo" className="bg-ink text-white rounded-full px-7 py-3 font-bold inline-flex items-center gap-2 hover:bg-black transition">
            Ver menú completo
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h18" />
              <path d="M6 8V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2" />
              <path d="M3 12h18" />
              <path d="M8 12v6a4 4 0 0 0 4 4h0a4 4 0 0 0 4-4v-6" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  )
}
