import OrdersByBranchChart from './OrdersByBranchChart';
import OrdersByDayChart from './OrdersByDayChart';
import OrdersByStatusChart from './OrdersByStatusChart';
import AvgDeliveryTimeChart from './AvgDeliveryTimeChart';
import OrderStatusTimesChart from './OrderStatusTimesChart';
import CancelledOrdersChart from './CancelledOrdersChart';
import ReportSection from '../shared/ReportSection';
import { ORDERS_DASHBOARD_TABS } from '../dashboardTabs';

export default function OrdersReportsSection() {
  return (
    <ReportSection
      title="Reportes de pedidos"
      tabsLabel="Secciones de reportes de pedidos"
      paramKey="tabPedidos"
      options={ORDERS_DASHBOARD_TABS}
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