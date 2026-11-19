import type { ReactNode } from "react";
import StatsGrid from "../components/pedidos/StatsGrid";
import SectionHeader from "../components/ui/SectionHeader";
import Badge from "../components/ui/Badge";
import { DASHBOARD_TABS, BRANCH_DASHBOARD_TABS } from "../components/admin/dashboard/dashboardTabs";
import ReportSection from "../components/admin/dashboard/shared/ReportSection";
import LowStockChart from "../components/admin/dashboard/LowStockChart";
import OutOfStockSection from "../components/admin/dashboard/OutOfStockSection";
import TopSellingChart from "../components/admin/dashboard/TopSellingChart";
import BestSellingChart from "../components/admin/dashboard/BestSellingChart";
import LeastSellingChart from "../components/admin/dashboard/LeastSellingChart";
import SalesByBranchChart from "../components/admin/dashboard/branches/SalesByBranchChart";
import ProductsByBranchChart from "../components/admin/dashboard/branches/ProductsByBranchChart";
import AttendedOrdersSection from "../components/admin/dashboard/branches/AttendedOrdersSection";
import PromotionsReportsSection from "../components/admin/dashboard/promotions/PromotionsReportsSection";
import OrdersReportsSection from "../components/admin/dashboard/orders/OrdersReportsSection";
import CustomersReportsSection from "../components/admin/dashboard/customers/CustomersReportsSection";
import { useAuth } from "../context/AuthContext";
import { getRoleLabel, isRegionalAdmin } from "../utils/roles";

const TAB_CONTENT: Record<string, ReactNode> = {
  "stock-bajo": <LowStockChart />,
  "sin-stock": <OutOfStockSection />,
  "top-facturacion": <TopSellingChart />,
  "mas-vendidos": <BestSellingChart />,
  "menos-vendidos": <LeastSellingChart />,
};

const BRANCH_TAB_CONTENT: Record<string, ReactNode> = {
  "sucursales-ventas": <SalesByBranchChart />,
  "sucursales-productos": <ProductsByBranchChart />,
  "sucursales-atendidos": <AttendedOrdersSection />,
};

function AdminDashboardPage() {
  const { user } = useAuth();
  const isRegional = isRegionalAdmin(user?.rol);
  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Admin";

  return (
    <>
      <div className="space-y-1">
        <SectionHeader
          level="h1"
          title={`Hola, ${fullName}.`}
          subtitle={
            isRegional
              ? "Bienvenido al panel de administración de tu sucursal."
              : "Bienvenido al panel de administración central."
          }
        />

        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] sm:text-base text-white/60">
          <span>
            Sesión iniciada:{" "}
            <strong className="font-semibold text-cream">{fullName}</strong>
          </span>
          <Badge variant="primary">
            <span className="sr-only">Rol: </span>
            <span>{getRoleLabel(user?.rol)}</span>
          </Badge>
        </p>
      </div>

      <div>
        <h2 className="font-display font-bold text-xl text-cream tracking-tight mb-2">
          Estadísticas
        </h2>
        <StatsGrid />
      </div>

      <ReportSection
        title="Reportes"
        tabsLabel="Secciones de reportes"
        paramKey="tab"
        options={DASHBOARD_TABS}
        content={TAB_CONTENT}
      />

      {!isRegional && (
        <ReportSection
          title="Reportes por sucursal"
          tabsLabel="Secciones de reportes por sucursal"
          paramKey="tabSucursal"
          options={BRANCH_DASHBOARD_TABS}
          content={BRANCH_TAB_CONTENT}
        />
      )}

      <PromotionsReportsSection />

      <OrdersReportsSection />

      <CustomersReportsSection />
    </>
  );
}

export default AdminDashboardPage;
