import { Link } from 'react-router-dom'

function HomePage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 py-16 text-center">
      <h1 className="font-display font-extrabold text-5xl md:text-7xl tracking-tight mb-6">
        Sabor callejero<br />
        <span className="text-brand">desde 2019</span>
      </h1>
      <p className="text-white/60 text-lg max-w-xl mx-auto mb-8">
        Burgers, papas y bebidas con onda. Palermo — CABA.
      </p>
      <Link
        to="/catalogo"
        className="inline-flex bg-brand text-white rounded-full px-8 py-3 font-bold text-sm hover:bg-brand-hover transition"
      >
        Ver menú
      </Link>
    </div>
  )
}

export default HomePage
