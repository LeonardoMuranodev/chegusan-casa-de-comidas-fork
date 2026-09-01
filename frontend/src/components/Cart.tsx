import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useCreateOrder } from '../services/orders'
import { getErrorMessage } from '../services/api'

const formatPrice = (price: number) => price.toLocaleString('es-AR')

function Cart() {
  const { items, updateQuantity, removeItem, clearCart, getTotal, getTotalItems } = useCart()
  const navigate = useNavigate()
  const { mutate: createOrder, isPending, error } = useCreateOrder()

  const handleConfirm = () => {
    createOrder(
      {
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        paymentMethod: 'Efectivo',
      },
      {
        onSuccess: (order) => {
          clearCart()
          navigate(`/seguimiento/${order.id}`)
        },
      },
    )
  }

  if (items.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-8 w-full">
        <h1 className="font-display font-extrabold text-[32px] tracking-tight mb-6">Tu carrito</h1>
        <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream border-[1.5px] border-dashed border-[rgba(255,251,234,0.13)] rounded-[24px] p-10 text-center">
          <svg className="w-12 h-12 mx-auto opacity-20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none"/>
            <circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none"/>
            <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.1a2 2 0 0 0 2-1.6L21 8H6"/>
          </svg>
          <div className="font-display font-bold text-xl mt-2">Tu carrito está vacío</div>
          <Link to="/catalogo" className="mt-3 inline-flex bg-brand text-white rounded-full px-6 py-2 text-xs font-bold">Ir al menú</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 w-full">
      <div className="grid lg:grid-cols-[1fr_360px] gap-8">
        <div className="space-y-4">
          <h1 className="font-display font-extrabold text-[32px] tracking-tight mb-2">Tu carrito</h1>

          {items.map(({ product, quantity }) => (
            <div key={product.id} className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[24px] border-[1.5px] border-[rgba(255,251,234,0.13)] p-4 flex gap-4">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-zinc-900 shrink-0">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center font-display font-extrabold text-white/25">CG</div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex justify-between">
                  <div>
                    <div className="font-display font-bold">{product.name}</div>
                    <div className="text-xs text-white/60">{product.description}</div>
                    <div className="text-xs font-bold mt-1">AR$ {formatPrice(product.price)}</div>
                  </div>
                  <button
                    onClick={() => removeItem(product.id)}
                    className="w-8 h-8 rounded-full bg-zinc-100 text-ink grid place-items-center hover:bg-red-50"
                    aria-label={`Eliminar ${product.name}`}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                      <line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>
                    </svg>
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center bg-zinc-100 text-ink rounded-full p-1">
                    <button
                      onClick={() => updateQuantity(product.id, -1)}
                      className="w-8 h-8 rounded-full bg-white text-ink shadow-sm grid place-items-center"
                      aria-label="Reducir cantidad"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/></svg>
                    </button>
                    <span className="w-10 text-center font-body font-bold">{quantity}</span>
                    <button
                      onClick={() => updateQuantity(product.id, 1)}
                      className="w-8 h-8 rounded-full bg-white text-ink shadow-sm grid place-items-center"
                      aria-label="Aumentar cantidad"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
                    </button>
                  </div>
                  <div className="font-body font-bold text-lg">AR$ <span>{formatPrice(product.price * quantity)}</span></div>
                </div>
              </div>
            </div>
          ))}

          <div className="flex gap-2">
            <Link to="/catalogo" className="bg-white text-ink border-[1.5px] border-[#1A1A1A] rounded-full px-4 py-2 text-xs font-bold">← Seguir comprando</Link>
            <button
              onClick={clearCart}
              className="bg-white text-ink border-[1.5px] border-[#1A1A1A] rounded-full px-4 py-2 text-xs font-bold flex items-center gap-2 hover:bg-red-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
              </svg>
              Vaciar carrito
            </button>
          </div>
        </div>

        <aside className="lg:sticky lg:top-[84px] h-fit">
          <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[28px] border-[1.5px] border-[rgba(255,251,234,0.13)] overflow-hidden">
            <div className="bg-ink text-white px-5 py-4 flex justify-between items-center">
              <span className="font-display font-bold">Resumen</span>
              <span className="text-xs font-bold bg-white text-ink rounded-full px-2.5 py-1">{getTotalItems()} ítems</span>
            </div>
            <div className="p-5 grid gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-white/60">Subtotal</span>
                <span className="font-bold">AR$ {formatPrice(getTotal())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Envío</span>
                <span className="font-bold text-emerald-400">Gratis</span>
              </div>
              <label className="flex gap-2">
                <input
                  placeholder="Cupón: CHEGU10"
                  className="flex-1 h-11 bg-zinc-50 border-[1.5px] border-[#1A1A1A] rounded-full px-4 text-sm text-ink"
                />
                <button className="bg-ink text-white rounded-full px-5 font-bold text-xs">Aplicar</button>
              </label>
              <div className="border-t-[1.5px] border-white/10 pt-3 flex justify-between items-center">
                <span className="font-display font-bold text-lg">Total</span>
                <span className="font-body font-extrabold text-2xl">AR$ {formatPrice(getTotal())}</span>
              </div>
              <button
                onClick={handleConfirm}
                disabled={isPending || items.length === 0}
                className="bg-brand text-white rounded-full py-3 font-bold text-center flex items-center justify-center gap-2 hover:bg-brand-hover transition disabled:opacity-50 disabled:cursor-not-allowed w-full"
              >
                {isPending ? 'Confirmando...' : 'Confirmar pedido'}
                {!isPending && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>}
              </button>
              {error && <p className="text-xs text-red-400 text-center">{getErrorMessage(error)}</p>}
              <p className="text-[11px] text-white/60">Al confirmar se genera el pedido Pendiente → Confirmado.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default Cart