export default function StatsGrid() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
      <div className="bg-white text-ink rounded-2xl border-[1.5px] border-ink p-4">
        <div className="text-xs font-bold tracking-widest opacity-50">TOTAL PEDIDOS</div>
        <div className="font-body font-extrabold text-2xl mt-1">14</div>
      </div>
      <div className="bg-white text-ink rounded-2xl border-[1.5px] border-ink p-4">
        <div className="text-xs font-bold tracking-widest opacity-50">GASTO TOTAL</div>
        <div className="font-body font-extrabold text-2xl mt-1">AR$ 184.300</div>
      </div>
      <div className="bg-white text-ink rounded-2xl border-[1.5px] border-ink p-4">
        <div className="text-xs font-bold tracking-widest opacity-50">TICKET PROMEDIO</div>
        <div className="font-body font-extrabold text-2xl mt-1">AR$ 13.164</div>
      </div>
      <div className="bg-ink text-white rounded-2xl p-4 border-[1.5px] border-ink">
        <div className="text-xs font-bold tracking-widest opacity-60">FAVORITO</div>
        <div className="font-body font-bold mt-1">Doble Chegusan (9×)</div>
      </div>
    </div>
  )
}
