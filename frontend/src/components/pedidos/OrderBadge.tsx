import type { PedidoEstado } from '../../types/pedido'

const styles: Record<PedidoEstado, string> = {
  Pendiente: 'bg-amber-400 text-ink',
  Confirmado: 'bg-cyan text-ink',
  'En camino': 'bg-brand text-white',
  Entregado: 'bg-emerald-500 text-white',
}

export default function OrderBadge({ estado }: { estado: PedidoEstado }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-bold border border-black/10 ${styles[estado]}`}>{estado}</span>
}
