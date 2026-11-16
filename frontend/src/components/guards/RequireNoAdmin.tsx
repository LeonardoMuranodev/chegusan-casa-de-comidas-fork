import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { PageLoaderSkeleton } from "../ui/Skeleton";
import { isPanelRole } from "../../utils/roles";

interface RequireNoAdminProps {
  children: ReactNode;
}

/**
 * Rutas de la tienda (públicas y de cliente): un administrador no puede
 * verlas, siempre es redirigido a su home (/admin).
 */
function RequireNoAdmin({ children }: RequireNoAdminProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoaderSkeleton />;
  }

  if (isPanelRole(user?.rol)) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}

export default RequireNoAdmin;
