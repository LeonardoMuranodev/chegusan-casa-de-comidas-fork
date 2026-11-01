import ReportSection from "../shared/ReportSection";
import { CUSTOMERS_DASHBOARD_TABS } from "../dashboardTabs";
import CustomersOverviewSection from "./CustomersOverviewSection";
import TopCustomersSection from "./TopCustomersSection";
import CustomersActivitySection from "./CustomersActivitySection";
import CustomersPreferencesSection from "./CustomersPreferencesSection";
import InactiveCustomersSection from "./InactiveCustomersSection";

export default function CustomersReportsSection() {
  return (
    <ReportSection
      title="Reportes de clientes"
      tabsLabel="Secciones de reportes de clientes"
      paramKey="tabClientes"
      options={CUSTOMERS_DASHBOARD_TABS}
      content={{
        "clientes-resumen": <CustomersOverviewSection />,
        "clientes-ranking": <TopCustomersSection />,
        "clientes-actividad": <CustomersActivitySection />,
        "clientes-preferencias": <CustomersPreferencesSection />,
        "clientes-inactivos": <InactiveCustomersSection />,
      }}
    />
  );
}
