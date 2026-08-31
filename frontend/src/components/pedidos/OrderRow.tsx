import { Link } from 'react-router-dom'
import type { Pedido } from '../../types/pedido'
import OrderBadge from './OrderBadge'

function formatPrice(n: number) {
  return n.toLocaleString('es-AR')
}

export default function OrderRow({ pedido }: { pedido: Pedido }) {
  return (
    <div className="grid md:grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr] gap-2 px-5 py-4 items-center hover:bg-white/5 text-white">
      <div>
        <div className="font-body font-bold">#{pedido.id}</div>
        <Link to={`/seguimiento/${pedido.id}`} className="text-xs font-bold text-sun hover:underline">
          Ver seguimiento →
        </Link>
      </div>
      <div className="text-sm">
        <div className="font-bold">{pedido.fecha}</div>
        <div className="text-xs text-white/60">{pedido.tipoEntrega ?? 'Delivery'}</div>
      </div>
      <div className="text-sm opacity-80">{pedido.items}</div>
      <div className="font-body font-bold">AR$ {formatPrice(pedido.total)}</div>
      <div>
        <OrderBadge estado={pedido.estado} />
      </div>
    </div>
  )
}
