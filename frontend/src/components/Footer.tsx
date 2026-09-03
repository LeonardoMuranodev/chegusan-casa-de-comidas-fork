import { Link } from 'react-router-dom'
import Logo from '../assets/logo-solid-small.svg?react'

function Footer() {
  return (
    <footer className="bg-ink text-white mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 py-10 grid md:grid-cols-3 gap-8">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <Logo className="w-10 h-10 object-contain" />
            <p className='font-display text-xl'>che Gusán!</p>
          </Link>
          <p className="text-sm opacity-70 mt-2">Sabor callejero desde 2019.</p>
          <div className="flex gap-2 mt-4">
            <a href="#" className="w-9 h-9 bg-white/10 rounded-full grid place-items-center hover:bg-white/20">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
              </svg>
            </a>
            <a href="#" className="w-9 h-9 bg-white/10 rounded-full grid place-items-center hover:bg-white/20">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
              </svg>
            </a>
          </div>
        </div>

        <div className="text-sm">
          <div className="text-xs font-bold tracking-widest opacity-50">NAVEGACIÓN</div>
          <ul className="mt-3 grid gap-2">
            <li><Link to="/catalogo" className="text-white/70 hover:text-white transition-colors">Catálogo</Link></li>
            <li><Link to="/carrito" className="text-white/70 hover:text-white transition-colors">Carrito</Link></li>
            <li><Link to="/pedidos" className="text-white/70 hover:text-white transition-colors">Pedidos</Link></li>
            <li><Link to="/nosotros" className="text-white/70 hover:text-white transition-colors">Nosotros</Link></li>
          </ul>
        </div>

        <div className="text-sm">
          <div className="text-xs font-bold tracking-widest opacity-50">CUENTA</div>
          <ul className="mt-3 grid gap-2">
            <li><Link to="/login" className="text-white/70 hover:text-white transition-colors">Iniciar sesión</Link></li>
            <li><Link to="/registro" className="text-white/70 hover:text-white transition-colors">Crear cuenta</Link></li>
          </ul>
        </div>

      </div>
    </footer>
  )
}

export default Footer
