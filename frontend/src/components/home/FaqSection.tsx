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

export default function FaqSection() {
  return (
    <section className="bg-transparent border-y-[1.5px] border-[rgba(255,251,234,0.13)]">
      <div className="max-w-[1280px] mx-auto px-4 py-12">
        <h3 className="font-display font-extrabold text-[28px] tracking-tight text-center">Preguntas frecuentes</h3>
        <div className="max-w-[760px] mx-auto mt-8 grid gap-3">
          {faqs.map((f) => (
            <details key={f.q} className="group bg-[rgba(255,251,234,0.08)] backdrop-blur-xl rounded-[20px] border-[1.5px] border-[rgba(255,251,234,0.13)] px-5 py-4">
              <summary className="flex items-center justify-between cursor-pointer font-display font-bold list-none">
                {f.q}
                <svg
                  className="w-5 h-5 transition-transform group-open:rotate-180"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p className="text-sm text-white/70 mt-3">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
