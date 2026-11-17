import OrdersByBranchChart from './OrdersByBranchChart';
import OrdersByDayChart from './OrdersByDayChart';
import OrdersByStatusChart from './OrdersByStatusChart';
import AvgDeliveryTimeChart from './AvgDeliveryTimeChart';
import OrderStatusTimesChart from './OrderStatusTimesChart';
import CancelledOrdersChart from './CancelledOrdersChart';
import ReportSection from '../shared/ReportSection';
import { ORDERS_DASHBOARD_TABS } from '../dashboardTabs';
import { useAuth } from '../../../../context/AuthContext';
import { isRegionalAdmin } from '../../../../utils/roles';

export default function OrdersReportsSection() {
  const { user } = useAuth();
  const options = isRegionalAdmin(user?.rol)
    ? ORDERS_DASHBOARD_TABS.filter((tab) => tab.id !== 'pedidos-por-sucursal')
    : ORDERS_DASHBOARD_TABS;

  return (
    <ReportSection
      title="Reportes de pedidos"
      tabsLabel="Secciones de reportes de pedidos"
      paramKey="tabPedidos"
      options={options}
      content={{
        'pedidos-por-sucursal': <OrdersByBranchChart />,
        'pedidos-por-dia': <OrdersByDayChart />,
        'pedidos-por-estado': <OrdersByStatusChart />,
        'pedidos-tiempo-entrega': <AvgDeliveryTimeChart />,
        'pedidos-tiempos-estado': <OrderStatusTimesChart />,
        'pedidos-cancelados': <CancelledOrdersChart />,
      }}
    />
  );
}