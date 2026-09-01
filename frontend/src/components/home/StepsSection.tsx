export default function StepsSection() {
  const steps = [
    { n: '01', title: 'Elegí', desc: 'Armá tu pedido en el catálogo.' },
    { n: '02', title: 'Confirmá', desc: 'Revisá tu carrito — total al instante.' },
    { n: '03', title: 'Seguí tu pedido', desc: 'Pendiente → Confirmado + historial.' },
  ]
  return (
    <section className="max-w-[1280px] mx-auto px-4 py-12">
      <h3 className="font-body font-extrabold text-[28px] text-center">Pedí en 3 pasos</h3>
      <div className="grid md:grid-cols-3 gap-6 mt-8">
        {steps.map((s) => (
          <div
            key={s.n}
            className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-cream rounded-[24px] border-[1.5px] border-[rgba(255,251,234,0.13)] border-ink p-6 text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-brand text-white grid place-items-center font-body font-extrabold mx-auto">{s.n}</div>
            <div className="font-display font-bold mt-3">{s.title}</div>
            <p className="text-sm text-white/70">{s.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
