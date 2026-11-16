import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { PageLoaderSkeleton } from "../ui/Skeleton";
import { isPanelRole } from "../../utils/roles";

interface RequireGuestProps {
  children: ReactNode;
}

/**
 * Pantalla de ingreso de administración (/admin/login): solo accesible sin sesión.
 * - Administrador autenticado → /admin (su home)
 * - Cliente autenticado → /
 * - Invitado → children
 */
function RequireGuest({ children }: RequireGuestProps) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <PageLoaderSkeleton />;
  }

  if (isAuthenticated) {
    return (
      <Navigate to={isPanelRole(user?.rol) ? "/admin" : "/"} replace />
    );
  }

  return <>{children}</>;
}

export default RequireGuest;
