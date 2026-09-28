import { useState } from "react";
import { Outlet } from "react-router-dom";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";

/**
 * Shell de administración (estilo Central Hub): sidebar fija a la
 * izquierda en desktop (drawer en mobile) + topbar, sin Footer.
 */
export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-200 focus:bg-cream focus:text-ink focus:font-bold focus:px-4 focus:py-2 focus:rounded-full"
      >
        Saltar al contenido
      </a>
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="lg:pl-60 flex flex-col min-h-screen">
        <AdminHeader onMenu={() => setSidebarOpen(true)} />
        <main id="admin-main" tabIndex={-1} className="flex-1 outline-none">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
