const faqs = [
  {
    q: '¿Cuánto tarda el envío?',
    a: 'En promedio 25-35 minutos según la zona y el horario. Podés seguir tu pedido en tiempo real desde "Seguimiento".',
  },
  {
    q: '¿Qué medios de pago aceptan?',
    a: 'Efectivo y MercadoPago. Podés elegir el medio de pago al confirmar tu pedido en el carrito.',
  },
  {
    q: '¿Hacen envíos a todo Palermo?',
    a: 'Cubrimos Palermo y barrios linderos con delivery propio. Si no estás seguro de tu zona, escribinos antes de confirmar.',
  },
  {
    q: '¿Puedo retirar por el local?',
    a: 'Sí, podés elegir "Retiro en local" al confirmar tu pedido. Te avisamos cuando esté listo para buscar.',
  },
]

import { ChevronDown } from 'lucide-react'

export default function FaqSection() {
  return (
    <section className="bg-transparent border-y-1.5 border-cream/13">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <h3 className="font-display font-extrabold text-28 tracking-tight text-center">Preguntas frecuentes</h3>
        <div className="max-w-760 mx-auto mt-8 grid gap-3">
          {faqs.map((f) => (
            <details key={f.q} className="group bg-cream/10 backdrop-blur-xl rounded-20 border-1.5 border-cream/15 px-5 py-4">
              <summary className="flex items-center justify-between cursor-pointer font-display font-bold list-none">
                {f.q}
                <ChevronDown className="w-5 h-5 transition-transform group-open:rotate-180" />
              </summary>
              <p className="text-sm text-white/70 mt-3">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}