const values = [
  {
    title: 'Sin vueltas, sin letra chica.',
    desc: 'Lo que ves en el menú es lo mismo que llega a tu casa, garantizado.',
  },
  {
    title: 'Hecho a fuego, no apurado.',
    desc: 'Carne hecha a la parrilla, con ese gustito ahumado que tanto te gusta.',
  },
  {
    title: 'Precio justo, porción real.',
    desc: 'No vas a encontrar hamburguesas como las nuestras en ningún otro lado, y menos al mismo precio.',
  },
]

export default function AboutValues() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="grid md:grid-cols-3 gap-6">
        {values.map((v) => (
          <div
            key={v.title}
            className="bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15 p-6 text-center"
          >
            <h2 className="font-display font-bold text-xl">{v.title}</h2>
            <p className="text-sm text-white/70 mt-2 leading-6">{v.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}