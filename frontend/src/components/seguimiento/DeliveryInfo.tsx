export default function DeliveryInfo() {
  return (
    <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[24px] border-[1.5px] border-[rgba(255,251,234,0.13)] p-5">
      <div className="font-display font-bold flex items-center gap-2">
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        Entrega
      </div>
      <p className="text-sm text-white/85 mt-2">Honduras 5800, Palermo. Timbre 2B. Tel: 11 5555-1234</p>
      <div className="mt-3 h-32 rounded-2xl bg-white/5 border border-dashed border-white/10 grid place-items-center text-sm text-white/70">Mapa — Próximamente</div>
    </div>
  )
}
