import { Link } from 'react-router-dom'
import StatsGrid from '../components/pedidos/StatsGrid'
import OrdersTable from '../components/pedidos/OrdersTable'

export default function PedidosPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 w-full">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-display font-extrabold text-[32px] tracking-tight">Pedidos</h1>
          <p className="text-sm text-white/60 mt-1">Historial completo — como en el template historial.html</p>
        </div>
        <Link to="/catalogo" className="hidden md:inline-flex bg-brand text-white rounded-full px-5 py-2.5 text-sm font-bold hover:bg-brand-hover transition">
          Pedir de nuevo
        </Link>
      </div>

      <StatsGrid />
      <OrdersTable />

      <div className="mt-6 text-center">
        <p className="text-xs text-white/40">Mostrando 4 de 14 pedidos — Mock estático</p>
      </div>
    </div>
  )
}
