import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useProducts } from '../../services/products'
import { getErrorMessage } from '../../services/api'

function formatPrice(n: number) {
  return n.toLocaleString('es-AR')
}

export default function FeaturedSection() {
  const { addItem } = useCart()
  const { data, isLoading, isError, error, refetch } = useProducts({ isAvailable: true })
  const products = useMemo(() => data?.pages.flatMap((p) => p.data).slice(0, 3) ?? [], [data])

  const handleAdd = (product: (typeof products)[number]) => {
    addItem(product)
  }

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
          {products.map((p) => {
            const theme = p.category?.name === 'Combos' ? '45 100% 50%' : '0 85% 55%'
            const badge = p.category?.name ?? 'Top'
            return (
              <article key={p.id} className="group w-full h-full" style={{ ['--theme-color' as string]: theme }}>
                <div className="relative block w-full h-[340px] rounded-[24px] overflow-hidden border-[1.5px] border-ink transition-all duration-500 ease-in-out">
                  <div
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-in-out group-hover:scale-110"
                    style={{ backgroundImage: `url('${p.imageUrl ?? 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80'}')` }}
                  ></div>
                  <div className="absolute inset-0 bg-black/15" />
                  <div
                    className="absolute inset-0"
                    style={{ background: `linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.70) 22%, transparent 40%)` }}
                  ></div>
                  <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-black/55 via-black/25 to-transparent pointer-events-none"></div>
                  <div className="relative flex flex-col justify-end h-full p-5 text-white">
                    <span className="inline-flex w-fit bg-white text-ink rounded-full px-2.5 py-1 text-[11px] font-bold border border-black/5">{badge}</span>
                    <h3
                      className="text-[22px] font-extrabold tracking-tight mt-2 drop-shadow break-words [overflow-wrap:anywhere] leading-[1.1]"
                      style={{ fontFamily: 'Syne, sans-serif' }}
                    >
                      {p.name}
                    </h3>
                    {p.description && (
                      <p className="text-sm text-white font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] break-words [overflow-wrap:anywhere] line-clamp-2 mt-1">{p.description}</p>
                    )}
                    <p className="inline-flex w-fit mt-2 bg-black/35 backdrop-blur-sm border border-white/15 rounded-full px-2.5 py-1 text-sm font-body font-bold text-white shadow-sm">
                      ${formatPrice(p.price)}
                    </p>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdd(p)}
                        className="flex-1 flex items-center justify-between bg-[hsl(var(--theme-color)/0.18)] backdrop-blur-md border border-[hsl(var(--theme-color)/0.28)] rounded-full px-4 py-2.5 transition-colors hover:bg-[hsl(var(--theme-color)/0.32)]"
                      >
                        <span className="text-sm font-bold">Agregar</span>
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                      <Link
                        to="/catalogo"
                        className="flex items-center gap-1 bg-white/90 text-ink rounded-full px-3.5 py-2.5 text-xs font-bold hover:bg-white transition"
                      >
                        Ver
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12h14" />
                          <path d="M12 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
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
