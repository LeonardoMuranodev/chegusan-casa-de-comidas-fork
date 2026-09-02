import { Link, useParams } from 'react-router-dom'
import OrderStatusTimeline from '../components/seguimiento/OrderStatusTimeline'
import OrderSummaryCard from '../components/seguimiento/OrderSummaryCard'
import DeliveryInfo from '../components/seguimiento/DeliveryInfo'
import ActionButton from '../components/ui/ActionButton'
import { useOrder } from '../services/orders'
import { getErrorMessage } from '../services/api'

export default function SeguimientoPage() {
  const { id } = useParams()
  const pedidoId = id ?? '4821'
  const { data: order, isLoading, isError, error } = useOrder(id ?? '')

  if (!id) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-8">
        <h1 className="font-display font-extrabold text-[32px] tracking-tight mb-2">Seguimiento de pedido</h1>
        <p className="text-sm text-white/60">Seleccioná un pedido desde tu historial.</p>
        <Link to="/pedidos" className="mt-4 inline-flex bg-brand text-white rounded-full px-6 py-2 text-xs font-bold">
          Ir a Pedidos
        </Link>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-8">
        <div className="animate-pulse bg-[rgba(255,251,234,0.06)] rounded-[28px] h-[400px]" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-8">
        <h1 className="font-display font-extrabold text-[32px] tracking-tight mb-2">Pedido #{pedidoId}</h1>
        <div className="bg-[rgba(255,251,234,0.08)] rounded-[24px] p-6 text-center">
          <p className="text-sm text-white/60">{getErrorMessage(error)}</p>
          <Link to="/pedidos" className="mt-3 inline-flex bg-brand text-white rounded-full px-6 py-2 text-xs font-bold">
            Ver historial
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 w-full">
      <h1 className="font-display font-extrabold text-[32px] tracking-tight mb-2">Seguimiento de pedido</h1>
      <p className="text-sm text-white/60">
        Pedido <span className="font-bold text-cream">#{order?.id.slice(0, 8).toUpperCase() ?? pedidoId}</span> — {order?.currentStatus}
      </p>

      <div className="mt-6 grid lg:grid-cols-[1.5fr_360px] gap-6">
        <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[28px] border-[1.5px] border-[rgba(255,251,234,0.13)] p-6">
          <div className="font-display font-bold flex items-center gap-2">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Estado actual — {order?.currentStatus}
          </div>
          <OrderStatusTimeline statusHistories={order?.statusHistories} currentStatus={order?.currentStatus} />
          <div className="mt-6 flex">
            <ActionButton to="/pedidos" variant="secondary">
              Ver todos los pedidos
            </ActionButton>
          </div>
        </div>

        <div className="grid gap-6">
          <OrderSummaryCard order={order} />
          <DeliveryInfo />
        </div>
      </div>
    </div>
  )
}
