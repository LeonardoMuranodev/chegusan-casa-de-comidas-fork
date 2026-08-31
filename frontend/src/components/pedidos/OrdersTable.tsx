import type { Pedido } from '../../types/pedido'
import OrderRow from './OrderRow'

const mockPedidos: Pedido[] = [
  { id: 4821, fecha: '24 Ago 2026 — 12:38', items: 'Doble x2, Papas, Coca x2', total: 23600, estado: 'Confirmado', tipoEntrega: 'Delivery' },
  { id: 4819, fecha: '22 Ago 2026 — 20:14', items: 'Doble Chegusan', total: 8400, estado: 'Entregado' },
  { id: 4815, fecha: '20 Ago 2026 — 13:02', items: 'Papas Chegusan x2', total: 6400, estado: 'Pendiente' },
  { id: 4812, fecha: '18 Ago 2026 — 19:45', items: 'Doble x1, Coca 500ml', total: 10200, estado: 'En camino' },
]

export default function OrdersTable() {
  return (
    <div className="mt-6 bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[28px] border-[1.5px] border-[rgba(255,251,234,0.13)] overflow-hidden">
      <div className="hidden md:grid grid-cols-[1.2fr_1fr_1fr_0.9fr_0.9fr] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85">
        <span>Pedido</span>
        <span>Fecha</span>
        <span>Ítems</span>
        <span>Total</span>
        <span>Estado</span>
      </div>
      <div className="divide-y divide-white/10">
        {mockPedidos.map((p) => (
          <OrderRow key={p.id} pedido={p} />
        ))}
      </div>
    </div>
  )
}
