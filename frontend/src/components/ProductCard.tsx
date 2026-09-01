import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../types/product'
import { useCart } from '../context/CartContext'

const formatPrice = (price: number) => price.toLocaleString('es-AR')

function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)

  const handleAdd = () => {
    addItem(product)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1200)
  }

  const theme = product.category?.name === 'Combos' ? '45 100% 50%' : '0 85% 55%'
  const badge = product.isAvailable ? (product.category?.name ?? 'Disponible') : 'No disponible'

  return (
    <article className="group w-full h-full" style={{ ['--theme-color' as string]: theme }}>
      <div className="relative block w-full h-[340px] rounded-[24px] overflow-hidden border-[1.5px] border-ink transition-all duration-500 ease-in-out">
        {product.imageUrl ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-in-out group-hover:scale-110"
              style={{ backgroundImage: `url('${product.imageUrl}')` }}
            />
            <div className="absolute inset-0 bg-black/15" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-brand/40 to-zinc-900" />
        )}
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.70) 22%, transparent 40%)` }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-black/55 via-black/25 to-transparent pointer-events-none" />
        <div className="relative flex flex-col justify-end h-full p-5 text-white">
          <span className="inline-flex w-fit bg-white text-ink rounded-full px-2.5 py-1 text-[11px] font-bold border border-black/5">{badge}</span>
          <h3
            className="text-[22px] font-extrabold tracking-tight mt-2 drop-shadow break-words [overflow-wrap:anywhere] leading-[1.1]"
            style={{ fontFamily: 'Syne, sans-serif' }}
          >
            {product.name}
          </h3>
          {product.description && (
            <p className="text-sm text-white font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] break-words [overflow-wrap:anywhere] line-clamp-2 mt-1">{product.description}</p>
          )}
          <p className="inline-flex w-fit mt-2 bg-black/35 backdrop-blur-sm border border-white/15 rounded-full px-2.5 py-1 text-sm font-body font-bold text-white shadow-sm">
            ${formatPrice(product.price)}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleAdd}
              disabled={added}
              className="flex-1 flex items-center justify-between bg-[hsl(var(--theme-color)/0.18)] backdrop-blur-md border border-[hsl(var(--theme-color)/0.28)] rounded-full px-4 py-2.5 transition-colors hover:bg-[hsl(var(--theme-color)/0.32)] disabled:opacity-70 text-white"
            >
              <span className="text-sm font-bold">{added ? 'Agregado ✓' : 'Agregar'}</span>
              {!added && (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
            </button>
            <Link
              to={`/catalogo#${product.id}`}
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
}

export default ProductCard