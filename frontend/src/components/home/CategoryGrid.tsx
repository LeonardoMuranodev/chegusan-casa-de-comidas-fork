import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useProducts } from '../../services/products'

const CATEGORY_IMAGES: Record<string, string> = {
  Hamburguesas: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80',
  Combos: 'https://images.unsplash.com/photo-1593246049226-ded77bf90326?auto=format&fit=crop&w=500&q=80',
  'Papas & Sides': 'https://images.unsplash.com/photo-1639744091981-2f826321fae6?fm=jpg&q=60&w=500&auto=format&fit=crop',
  Papas: 'https://images.unsplash.com/photo-1639744091981-2f826321fae6?fm=jpg&q=60&w=500&auto=format&fit=crop',
  Pizzas: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&q=80',
  Empanadas: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=500&q=80',
  Bebidas: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=500&q=80',
  Postres: 'https://images.unsplash.com/photo-1636405189565-4cbc66136815?fm=jpg&q=60&w=700&auto=format&fit=crop',
}

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=500&q=80'

export default function CategoryGrid() {
  const { data, isLoading } = useProducts({})
  const products = useMemo(() => data?.pages.flatMap((p) => p.data) ?? [], [data])

  const topCategories = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>()
    products.forEach((p) => {
      if (!p.category) return
      const key = p.category.id
      const entry = map.get(key)
      if (entry) entry.count += 1
      else map.set(key, { id: p.category.id, name: p.category.name, count: 1 })
    })
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }, [products])

  const showSkeleton = isLoading && topCategories.length === 0

  return (
    <section className="max-w-[1280px] mx-auto px-4 py-10">
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display font-extrabold text-[32px] tracking-tight">Elegí tu antojo</h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-6">
        {showSkeleton
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-[rgba(255,251,234,0.06)] rounded-[24px] h-[180px]" />
            ))
          : topCategories.map((c) => (
              <Link
                key={c.id}
                to="/catalogo"
                className="group bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[24px] border-[1.5px] border-ink p-3 overflow-hidden hover:border-white/15 transition-colors"
              >
                <div className="aspect-square rounded-2xl overflow-hidden bg-zinc-100">
                  <img
                    src={CATEGORY_IMAGES[c.name] ?? FALLBACK_IMAGE}
                    alt={c.name}
                    className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                </div>
                <div className="font-display font-bold mt-3">{c.name}</div>
                <div className="text-xs text-white/60 font-semibold">
                  {c.count} {c.count === 1 ? 'producto' : 'productos'}
                </div>
              </Link>
            ))}
        <Link
          to="/catalogo"
          className="bg-ink text-white rounded-[24px] p-5 flex flex-col justify-between hover:bg-black transition min-h-[180px] lg:min-h-[200px] border-[1.5px] border-ink"
        >
          <div className="font-display font-bold text-lg leading-tight">
            Ver todo
            <br />
            el menú
          </div>
          <span className="mt-4 inline-flex items-center gap-2 bg-white text-ink rounded-full px-3 py-2 text-xs font-bold w-fit">
            Explorar
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="M12 5l7 7-7 7" />
            </svg>
          </span>
        </Link>
      </div>
    </section>
  )
}
