import { Link, useNavigate } from "react-router-dom";
import { Instagram, MapPin } from "lucide-react";
import Brand from "./Brand";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

function Footer() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // si falla, limpiamos igual
    } finally {
      logout();
      navigate("/login");
    }
  };

  return (
    <footer className="bg-ink text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-12 grid md:grid-cols-3 gap-8">
        <div>
          <Brand />
          <p className="text-sm opacity-70 mt-2">Sabor callejero desde 2019.</p>
          <div className="flex gap-2 mt-4">
            <a
              href="https://www.instagram.com/che.gu.san/ "
              aria-label="Instagram - Che Gusán"
              title="Seguinos en Instagram"
              className="w-9 h-9 bg-white/10 rounded-full grid place-items-center hover:bg-white/20 cursor-pointer border border-white/10 hover:border-white/20 transition"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://maps.app.goo.gl/vkSJfUtMy9n7QbAT8"
              aria-label="Ubicación - Palermo"
              title="Ver ubicación en mapa"
              className="w-9 h-9 bg-white/10 rounded-full grid place-items-center hover:bg-white/20 cursor-pointer border border-white/10 hover:border-white/20 transition"
            >
              <MapPin className="w-4 h-4" />
            </a>
            <span className="ml-1 self-center text-xs font-bold text-white/60 hidden sm:inline">
              Seguinos
            </span>
          </div>
        </div>

        <div className="text-sm">
          <div className="text-xs font-bold tracking-widest opacity-50">
            NAVEGACIÓN
          </div>
          <ul className="mt-3 grid gap-2">
            <li>
              <Link
                to="/"
                className="text-white/70 hover:text-white transition-colors cursor-pointer"
              >
                Inicio
              </Link>
            </li>
            <li>
              <Link
                to="/catalogo"
                className="text-white/70 hover:text-white transition-colors cursor-pointer"
              >
                Catálogo
              </Link>
            </li>
            {isAuthenticated && (
              <li>
                <Link
                  to="/carrito"
                  className="text-white/70 hover:text-white transition-colors cursor-pointer"
                >
                  Carrito
                </Link>
              </li>
            )}
            {isAuthenticated && (
              <li>
                <Link
                  to="/pedidos"
                  className="text-white/70 hover:text-white transition-colors cursor-pointer"
                >
                  Pedidos
                </Link>
              </li>
            )}
            <li>
              <Link
                to="/nosotros"
                className="text-white/70 hover:text-white transition-colors cursor-pointer"
              >
                Nosotros
              </Link>
            </li>
            <li>
              <Link
                to="/reclamos"
                className="text-white/70 hover:text-white transition-colors cursor-pointer"
              >
                Reclamos y Quejas
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-sm">
          <div className="text-xs font-bold tracking-widest opacity-50">
            CUENTA
          </div>
          <ul className="mt-3 grid gap-2">
            {!isAuthenticated && (
              <>
                <li>
                  <Link
                    to="/login"
                    className="text-white/70 hover:text-white transition-colors cursor-pointer"
                  >
                    Iniciar sesión
                  </Link>
                </li>
                <li>
                  <Link
                    to="/signup"
                    className="text-white/70 hover:text-white transition-colors cursor-pointer"
                  >
                    Crear cuenta
                  </Link>
                </li>
              </>
            )}
            {isAuthenticated && (
              <li>
                <button
                  onClick={handleLogout}
                  className="text-white/70 hover:text-white transition-colors cursor-pointer"
                >
                  Cerrar sesión
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
