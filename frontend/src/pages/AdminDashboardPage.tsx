import { useId, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import StatsGrid from "../components/pedidos/StatsGrid";
import SectionHeader from "../components/ui/SectionHeader";
import Card from "../components/ui/Card";
import Tabs from "../components/ui/Tabs";
import { DASHBOARD_TABS } from "../components/admin/dashboard/dashboardTabs";
import LowStockChart from "../components/admin/dashboard/LowStockChart";
import OutOfStockSection from "../components/admin/dashboard/OutOfStockSection";
import TopSellingChart from "../components/admin/dashboard/TopSellingChart";
import BestSellingChart from "../components/admin/dashboard/BestSellingChart";
import LeastSellingChart from "../components/admin/dashboard/LeastSellingChart";
import { useAuth } from "../context/AuthContext";

const TAB_CONTENT: Record<string, ReactNode> = {
  "stock-bajo": <LowStockChart />,
  "sin-stock": <OutOfStockSection />,
  "top-facturacion": <TopSellingChart />,
  "mas-vendidos": <BestSellingChart />,
  "menos-vendidos": <LeastSellingChart />,
};

function AdminDashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabsId = useId();

  const requestedTab = searchParams.get("tab") ?? DASHBOARD_TABS[0].id;
  const activeTab = DASHBOARD_TABS.some((option) => option.id === requestedTab)
    ? requestedTab
    : DASHBOARD_TABS[0].id;

  const handleTabChange = (id: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (id === DASHBOARD_TABS[0].id) next.delete("tab");
      else next.set("tab", id);
      return next;
    });
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title={`Hola, ${user?.first_name ?? "Admin"}.`}
        subtitle="Bienvenido al panel de administración central."
      />

      <div>
        <h2 className="font-display font-bold text-xl text-cream tracking-tight mb-2">
          Estadísticas
        </h2>
        <StatsGrid />
      </div>

      <div>
        <h2 className="font-display font-bold text-xl text-cream tracking-tight mb-2">
          Reportes
        </h2>
        <Card className="rounded-20" padding="p-5">
          <Tabs
            id={tabsId}
            value={activeTab}
            onChange={handleTabChange}
            options={DASHBOARD_TABS}
            label="Secciones de reportes"
          />
          <div
            id={`${tabsId}-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`${tabsId}-tab-${activeTab}`}
            tabIndex={0}
            className="mt-5"
          >
            {TAB_CONTENT[activeTab] ?? TAB_CONTENT[DASHBOARD_TABS[0].id]}
          </div>
        </Card>
      </div>
    </>
  );
}

export default AdminDashboardPage;