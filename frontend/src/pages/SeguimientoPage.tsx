import { Link, useParams } from 'react-router-dom'
import OrderStatusTimeline from '../components/seguimiento/OrderStatusTimeline'
import OrderSummaryCard from '../components/seguimiento/OrderSummaryCard'
import DeliveryInfo from '../components/seguimiento/DeliveryInfo'

export default function SeguimientoPage() {
  const { id } = useParams()
  const pedidoId = id ?? '4821'

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 w-full">
      <h1 className="font-display font-extrabold text-[32px] tracking-tight mb-2">Seguimiento de pedido</h1>
      <p className="text-sm text-white/60">
        Pedido <span className="font-bold text-cream">#{pedidoId}</span> — Seguimiento en tiempo real
      </p>

      <div className="mt-6 grid lg:grid-cols-[1.5fr_360px] gap-6">
        <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[28px] border-[1.5px] border-[rgba(255,251,234,0.13)] p-6">
          <div className="font-display font-bold flex items-center gap-2">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Estado actual
          </div>
          <OrderStatusTimeline />
          <div className="mt-6 flex gap-2">
            <Link to="/pedidos" className="text-xs font-bold bg-white text-ink rounded-full px-4 py-2 border">Ver todos los pedidos</Link>
            <span className="text-xs text-white/50 self-center">Actualizado hace instantes</span>
          </div>
        </div>

        <div className="grid gap-6">
          <OrderSummaryCard pedidoId={pedidoId} />
          <DeliveryInfo />
        </div>
      </div>
    </div>
  )
}
