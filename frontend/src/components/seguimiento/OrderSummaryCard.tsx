import { Link } from 'react-router-dom'

type Props = {
  pedidoId: string | number
}

export default function OrderSummaryCard({ pedidoId }: Props) {
  return (
    <div className="bg-white text-ink rounded-[24px] border-[1.5px] border-[#1A1A1A] p-5">
      <div className="flex justify-between items-center">
        <span className="font-display font-bold">Pedido #{pedidoId}</span>
        <span className="text-xs font-bold bg-ink text-white rounded-full px-2.5 py-1">Confirmado</span>
      </div>
      <div className="mt-3 grid gap-2 text-sm">
        <div className="flex justify-between"><span className="opacity-60">Doble Chegusan x2</span><span className="font-bold">AR$ 16.800</span></div>
        <div className="flex justify-between"><span className="opacity-60">Papas Chegusan</span><span className="font-bold">AR$ 3.200</span></div>
        <div className="flex justify-between"><span className="opacity-60">Coca-Cola 500ml x2</span><span className="font-bold">AR$ 3.600</span></div>
        <div className="border-t border-zinc-200 pt-3 flex justify-between items-center">
          <span className="font-display font-bold">Total</span>
          <span className="font-extrabold text-xl">AR$ 23.600</span>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Link to="/pedidos" className="flex-1 bg-ink text-white rounded-full py-2.5 font-bold text-sm text-center">Ver historial</Link>
        <Link to="/catalogo" className="flex-1 bg-white text-ink border-[1.5px] border-ink rounded-full py-2.5 font-bold text-sm text-center">Volver al menú</Link>
      </div>
    </div>
  )
}
