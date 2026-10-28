import PromotionsMoreUsedChart from './PromotionsMoreUsedChart';
import PromotionsTopRevenueChart from './PromotionsTopRevenueChart';
import PromotionsLeastUsedChart from './PromotionsLeastUsedChart';
import PromotionsSalesImpactChart from './PromotionsSalesImpactChart';
import ReportSection from '../shared/ReportSection';
import { PROMOTIONS_DASHBOARD_TABS } from '../dashboardTabs';

export default function PromotionsReportsSection() {
  return (
    <ReportSection
      title="Reportes de promociones"
      tabsLabel="Secciones de reportes de promociones"
      paramKey="tabPromociones"
      options={PROMOTIONS_DASHBOARD_TABS}
      content={{
        'promociones-mas-utilizadas': <PromotionsMoreUsedChart />,
        'promociones-mayor-ingreso': <PromotionsTopRevenueChart />,
        'promociones-menos-elegidas': <PromotionsLeastUsedChart />,
        'promociones-impacto-ventas': <PromotionsSalesImpactChart />,
      }}
    />
  );
}
