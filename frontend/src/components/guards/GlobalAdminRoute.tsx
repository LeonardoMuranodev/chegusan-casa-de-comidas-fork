import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { PageLoaderSkeleton } from "../ui/Skeleton";
import { isGlobalAdmin } from "../../utils/roles";

interface GlobalAdminRouteProps {
  children: ReactNode;
}

function GlobalAdminRoute({ children }: GlobalAdminRouteProps) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <PageLoaderSkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isGlobalAdmin(user?.rol)) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}

export default GlobalAdminRoute;
