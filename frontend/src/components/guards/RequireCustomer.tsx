import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { PageLoaderSkeleton } from "../ui/Skeleton";
import { isPanelRole } from "../../utils/roles";

interface RequireCustomerProps {
  children: ReactNode;
}

/**
 * Rutas privadas de cliente (/carrito, /pedidos, /perfil, /seguimiento):
 * requieren sesión de un usuario no administrador.
 * - Invitado → /login
 * - Administrador → /admin (su home)
 */
function RequireCustomer({ children }: RequireCustomerProps) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoaderSkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (isPanelRole(user?.rol)) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}

export default RequireCustomer;
