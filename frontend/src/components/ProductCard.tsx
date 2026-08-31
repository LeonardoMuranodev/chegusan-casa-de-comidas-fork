import { useState } from 'react'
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

  return (
    <article className="flex flex-col bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[24px] border-[1.5px] border-[rgba(255,251,234,0.13)] overflow-hidden hover:border-brand/50 transition">
      <div className="aspect-[4/3] bg-zinc-900 overflow-hidden">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full grid place-items-center bg-gradient-to-br from-brand/30 to-zinc-900">
            <span className="font-display font-extrabold text-4xl text-white/30">CG</span>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display font-bold text-lg leading-tight">{product.name}</h3>
          <span className="shrink-0 font-body font-extrabold text-brand text-lg">
            AR$ {formatPrice(product.price)}
          </span>
        </div>
        {product.description && (
          <p className="text-xs text-white/60 mt-1 line-clamp-2">{product.description}</p>
        )}
        <button
          onClick={handleAdd}
          disabled={added}
          className="mt-4 w-full bg-brand text-white rounded-full py-2.5 font-bold text-xs hover:bg-brand-hover transition disabled:opacity-70"
        >
          {added ? 'Agregado ✓' : 'Agregar al carrito'}
        </button>
      </div>
    </article>
  )
}

export default ProductCard