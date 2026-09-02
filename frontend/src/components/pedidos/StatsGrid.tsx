export default function StatsGrid() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
      <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[20px] border-[1.5px] border-[rgba(255,251,234,0.13)] px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">TOTAL PEDIDOS</div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">14</div>
      </div>
      <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[20px] border-[1.5px] border-[rgba(255,251,234,0.13)] px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">GASTO TOTAL</div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">AR$ 184.300</div>
      </div>
      <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[20px] border-[1.5px] border-[rgba(255,251,234,0.13)] px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">TICKET PROMEDIO</div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">AR$ 13.164</div>
      </div>
      <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[20px] border-[1.5px] border-[rgba(255,251,234,0.13)] px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">FAVORITO</div>
        <div className="font-body font-bold mt-1 text-white">Doble Chegusan (9×)</div>
      </div>
    </div>
  )
}
