import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const { getTotalItems } = useCart()
  const totalItems = getTotalItems()

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <header
        id="siteHeader"
        className={`sticky top-0 z-50 transition-colors duration-300 ${
          scrolled ? 'bg-[rgba(15,15,15,0.92)] backdrop-blur-xl border-b border-[rgba(255,251,234,0.13)]' : 'bg-transparent'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 h-[72px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand text-white grid place-items-center">
              <span className="font-display font-extrabold text-[18px] tracking-wide">CG</span>
            </div>
          </Link>

          <nav className="hidden md:flex gap-1 items-center" aria-label="Principal">
            <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>Inicio</Link>
            <Link to="/catalogo" className={`nav-link ${isActive('/catalogo') ? 'active' : ''}`}>Menú</Link>
            <Link to="/seguimiento" className={`nav-link ${isActive('/seguimiento') ? 'active' : ''}`}>Seguimiento</Link>
            <Link to="/pedidos" className={`nav-link ${isActive('/pedidos') ? 'active' : ''}`}>Pedidos</Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/catalogo" className="hidden md:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-zinc-900 text-white font-bold text-sm hover:bg-black transition">
              Buscar
              <svg className="w-4 h-4 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
              </svg>
            </Link>
            <Link to="/login" className="w-10 h-10 rounded-full bg-white text-ink border-[1.5px] border-[#1A1A1A] grid place-items-center hover:bg-zinc-50 transition" aria-label="Cuenta">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
            </Link>
            <Link to="/carrito" className="relative h-10 inline-flex items-center gap-2 bg-brand text-white rounded-full px-5 font-bold text-sm hover:bg-brand-hover transition">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none"/>
                <circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none"/>
                <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.1a2 2 0 0 0 2-1.6L21 8H6"/>
              </svg>
              Carrito
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-sun text-ink text-[11px] font-extrabold grid place-items-center">
                  {totalItems}
                </span>
              )}
            </Link>
            <button
              className="md:hidden w-10 h-10 rounded-full border-[1.5px] border-[rgba(255,251,234,0.13)] bg-[rgba(255,251,234,0.06)] text-cream flex items-center justify-center"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menú"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4" width="7" height="7" rx="1.3"/><rect x="13" y="4" width="7" height="7" rx="1.3"/><rect x="4" y="13" width="7" height="7" rx="1.3"/><rect x="13" y="13" width="7" height="7" rx="1.3"/>
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 bg-[#0F0F0F] text-cream z-[100] p-5 flex flex-col gap-5 overflow-y-auto">
          <div className="flex justify-between items-center">
            <div className="font-display font-extrabold text-xl"><b>CG</b></div>
            <button
              className="w-10 h-10 rounded-full border-[1.5px] border-[rgba(255,251,234,0.13)] bg-[rgba(255,251,234,0.06)] text-cream flex items-center justify-center"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 5l14 14M19 5 5 19"/>
              </svg>
            </button>
          </div>
          <Link to="/" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Inicio</Link>
          <Link to="/catalogo" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Menú</Link>
          <Link to="/carrito" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Carrito</Link>
          <Link to="/seguimiento" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Seguimiento</Link>
          <Link to="/pedidos" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Pedidos</Link>
          <Link to="/login" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Ingresar</Link>
        </div>
      )}
    </>
  )
}

export default Header
