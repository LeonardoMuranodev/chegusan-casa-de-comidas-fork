import PromotionsMoreUsedChart from './PromotionsMoreUsedChart';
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
        'promociones-impacto-ventas': <PromotionsSalesImpactChart />,
      }}
    />
  );
}