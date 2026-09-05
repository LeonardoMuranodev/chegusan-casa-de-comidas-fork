import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import ActionButton from './ui/ActionButton'
import Pill from './ui/Pill'
import Logo from '../assets/logo-solid-small.svg?react'
import { LogOut, User } from 'lucide-react'
import LogoutModal from './LogoutModal'

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const { getTotalItems } = useCart()
  const { user } = useAuth()
  const [showLogoutModal, setShowLogoutModal] = useState(false)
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
        className={`sticky top-0 z-50 transition-colors duration-300 ${scrolled ? 'bg-[rgba(15,15,15,0.92)] backdrop-blur-xl border-b border-[rgba(255,251,234,0.13)]' : 'bg-transparent'
          }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 h-[72px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <Logo className="w-10 h-10 object-contain" />
            <p className='font-display text-xl hidden sm:inline'>che Gusán!</p>
          </Link>

          <nav className="hidden md:flex gap-1 items-center" aria-label="Principal">
            <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>Inicio</Link>
            <Link to="/catalogo" className={`nav-link ${isActive('/catalogo') ? 'active' : ''}`}>Menú</Link>
            <Link to="/pedidos" className={`nav-link ${isActive('/pedidos') ? 'active' : ''}`}>Pedidos</Link>
            <Link to="/nosotros" className={`nav-link ${isActive('/nosotros') ? 'active' : ''}`}>Nosotros</Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden md:flex items-center gap-2 border-[1.5px] border-[#1A1A1A] rounded-full px-3 py-1 bg-white text-ink transition">
                <span className="text-xs font-bold leading-none truncate max-w-[80px]">{user.first_name}</span>
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#131313]/60 bg-zinc-100 rounded px-1.5 py-0.5">{user.rol}</span>
                <button onClick={() => setShowLogoutModal(true)} className="w-7 h-7 rounded-full bg-brand text-white flex items-center justify-center hover:opacity-80 transition" aria-label="Cerrar sesión">
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="hidden md:grid w-10 h-10 rounded-full bg-white text-ink border-[1.5px] border-[#1A1A1A] place-items-center hover:bg-zinc-50 transition" aria-label="Cuenta">
                <User className="w-5 h-5" />
              </Link>
            )}
            <ActionButton to="/carrito" variant="brand" size="md" className="relative h-10">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none" />
                <circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none" />
                <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.1a2 2 0 0 0 2-1.6L21 8H6" />
              </svg>
              Carrito
              {totalItems > 0 && (
                <Pill variant="sun" size="sm" className="absolute -top-1 -right-1 min-w-5 h-5 px-1 text-[11px] grid place-items-center">
                  {totalItems}
                </Pill>
              )}
            </ActionButton>
            <button
              className="md:hidden w-10 h-10 rounded-full border-[1.5px] border-[rgba(255,251,234,0.13)] bg-[rgba(255,251,234,0.06)] text-cream flex items-center justify-center"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menú"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4" width="7" height="7" rx="1.3" /><rect x="13" y="4" width="7" height="7" rx="1.3" /><rect x="4" y="13" width="7" height="7" rx="1.3" /><rect x="13" y="13" width="7" height="7" rx="1.3" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 bg-[#0F0F0F] text-cream z-[100] p-5 flex flex-col gap-5 overflow-y-auto">
          <div className="flex justify-between items-center">
            <Logo className="w-10 h-10 object-contain" />
            <button
              className="w-10 h-10 rounded-full border-[1.5px] border-[rgba(255,251,234,0.13)] bg-[rgba(255,251,234,0.06)] text-cream flex items-center justify-center"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 5l14 14M19 5 5 19" />
              </svg>
            </button>
          </div>
          <Link to="/" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Inicio</Link>
          <Link to="/catalogo" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Menú</Link>
          <Link to="/carrito" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Carrito</Link>
          <Link to="/pedidos" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Pedidos</Link>
          <Link to="/nosotros" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Nosotros</Link>

          {user ? (
            <button className="font-display font-extrabold text-[34px] uppercase tracking-tight text-left text-brand" onClick={() => {
              setMobileOpen(false);
              setShowLogoutModal(true);
            }}>Cerrar Sesión</button>
          ) : (
            <Link to="/login" className="font-display font-extrabold text-[34px] uppercase tracking-tight" onClick={() => setMobileOpen(false)}>Ingresar</Link>
          )}
        </div>
      )}

      {/* Logout Modal Portal */}
      <LogoutModal isOpen={showLogoutModal} onClose={() => setShowLogoutModal(false)} />
    </>
  )
}

export default Header
