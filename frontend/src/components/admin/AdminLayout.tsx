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
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="lg:pl-60 flex flex-col min-h-screen">
        <AdminHeader onMenu={() => setSidebarOpen(true)} />
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
