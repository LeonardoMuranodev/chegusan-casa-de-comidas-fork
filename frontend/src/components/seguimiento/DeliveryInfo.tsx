import { MapPin } from 'lucide-react'

export default function DeliveryInfo() {
  return (
    <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15 p-5">
      <div className="font-display font-bold flex items-center gap-2">
        <MapPin className="w-5 h-5" />
        Entrega
      </div>
      <p className="text-sm text-white/85 mt-2">Honduras 5800, Palermo. Timbre 2B. Tel: 11 5555-1234</p>
      <div className="mt-3 h-32 rounded-2xl bg-white/5 border border-dashed border-white/10 grid place-items-center text-sm text-white/70">Mapa — Próximamente</div>
    </div>
  )
}