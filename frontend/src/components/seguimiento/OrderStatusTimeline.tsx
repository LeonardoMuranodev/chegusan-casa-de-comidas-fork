type EstadoItem = {
  label: string
  time: string
  desc: string
  variant: 'done' | 'active' | 'muted'
}

const fallbackEstados: EstadoItem[] = [
  {
    label: 'Pendiente',
    time: '12:38 ✓',
    desc: 'Recibido y en cola de cocina.',
    variant: 'done',
  },
  {
    label: 'Confirmado',
    time: '12:42 — ahora',
    desc: '¡En preparación! Llega aprox. 13:05.',
    variant: 'active',
  },
  {
    label: 'En camino',
    time: '—',
    desc: 'En camino a tu dirección.',
    variant: 'muted',
  },
]

function IconDone() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 13l4 4L19 7" />
    </svg>
  )
}
function IconFlame() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 2.6 3 4.5 3 5.5a5 5 0 0 1-10 0c0-.5.3-1 1-1.5z" />
      <path d="M9 18c-1 0-2-.5-2-1.5" />
    </svg>
  )
}
function IconPackage() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.3 7L12 12l8.7-5" />
      <path d="M12 22V12" />
    </svg>
  )
}

import Pill from '../ui/Pill'

type Props = {
  statusHistories?: { status: string; dateTime: string }[]
  currentStatus?: string
}

export default function OrderStatusTimeline({ statusHistories, currentStatus }: Props) {
  const timeline: EstadoItem[] =
    statusHistories && statusHistories.length > 0
      ? statusHistories
          .slice()
          .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
          .map((h) => {
            const isActive = h.status === currentStatus
            return {
              label: h.status,
              time: new Date(h.dateTime).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
              desc: isActive ? 'Estado actual' : 'Completado',
              variant: isActive ? ('active' as const) : ('done' as const),
            }
          })
      : fallbackEstados

  return (
    <div className="mt-6 relative isolate">
      <div className="absolute left-[18px] top-3 bottom-8 w-[2px] bg-zinc-200 -z-10"></div>
      <div className="grid gap-5 relative z-10">
        {timeline.map((e) => (
          <div key={e.label} className={`flex gap-4 ${e.variant === 'muted' ? 'opacity-40' : ''}`}>
            <div
              className={`w-9 h-9 rounded-full grid place-items-center shrink-0 ${
                e.variant === 'done' ? 'bg-emerald-500 text-white' : e.variant === 'active' ? 'bg-brand text-white' : 'bg-zinc-100 text-ink border'
              }`}
            >
              {e.variant === 'done' ? <IconDone /> : e.variant === 'active' ? <IconFlame /> : <IconPackage />}
            </div>
            <div
              className={`flex-1 rounded-2xl p-4 border-[1.5px] backdrop-blur-xl ${
                e.variant === 'muted'
                  ? 'bg-white/5 text-white/60 border-dashed border-white/10'
                  : 'bg-[rgba(255,251,234,0.08)] text-cream border-[rgba(255,251,234,0.13)]'
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="font-display font-bold">{e.label}</span>
                <Pill>{e.time}</Pill>
              </div>
              <p className={`text-sm ${e.variant === 'done' ? 'text-white/80' : e.variant === 'muted' ? 'text-white/70' : 'text-white'}`}>{e.desc}</p>
              {e.variant === 'active' && (
                <div className="mt-2 flex gap-2 text-xs font-semibold">
                  <span className="bg-white text-ink rounded-full px-2.5 py-1 border">⏱ 18–25 min</span>
                  <span className="bg-white text-ink rounded-full px-2.5 py-1 border">Honduras 5800</span>
                </div>
              )}
              {e.variant === 'muted' && <p className="text-sm text-white/60">El repartidor te avisa al salir.</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
