# Reportes de Promociones — Frontend (Juan)

## PROMPT 1 — (Modo Plan) Implementar reportes de promociones en frontend

Implementar la UI de reportes de Promociones reutilizando los componentes compartidos (`ReportSection`, `PeriodSelector`, `ReportChartShell`, `ReportSelect`, `useTabParam`) del dashboard. Seguir exactamente `reportes.md`.

### 1. Alcance
Agregar la sección de **Promociones** al Dashboard con dos pestañas:
- **Promociones más utilizadas** (correspondiente a `/promotions/more-used`)
- **Impacto sobre las ventas de una promoción** (correspondiente a `/promotions/sales-impact`)

### 2. Archivos a crear/modificar (frontend)
- `frontend/src/services/reports/promotions.ts` — hook con `useQuery`, `queryKey: ["reports", "promotions", ...params]`, llama a los endpoints backend.
- `frontend/src/types/report.ts` — agregar tipos para respuestas/params de promociones (en bloque comentado por dominio, sin tocar otros).
- `frontend/src/components/admin/dashboard/promotions/` — carpeta con componentes para cada gráfico (ej. `PromotionsMoreUsedChart.tsx`, `PromotionsSalesImpactChart.tsx`).
- `frontend/src/components/admin/dashboard/promotions/PromotionsReportsSection.tsx` — usa `ReportSection` con `title="Reportes de promociones"`, `tabsLabel="Secciones de reportes de promociones"`, `paramKey="tabPromociones"`, `options={PROMOTIONS_DASHBOARD_TABS}`, `content={...}`.
- `frontend/src/dashboardTabs.ts` — agregar **array propio** `PROMOTIONS_DASHBOARD_TABS` con formato `"<dominio>-<nombre>"` (ej. `promociones-mas-utilizadas`, `promociones-impacto-ventas`). NO tocar otros arrays.
- `frontend/src/pages/admin/AdminDashboardPage.tsx` — registrar `<PromotionsReportsSection />` en la sección correspondiente (mantener orden/estilo existente).

### 3. Requisitos de UI
- Gráfico: header con descripción + `PeriodSelector`. Cuerpo con `ReportChartShell` (loading/error/vacío). Usar `ResponsiveContainer`, `BarChart layout="vertical"`, `Tooltip` oscuro, `Bar fill="hsl(45 100% 50%)" radius maxBarSize={24}`.
- Montos con `formatPrice()` (`frontend/src/utils/format`).
- Sincronizar tab con URL vía `ReportSection`/`useTabParam`.
- Reutilizar selects compartidos (`ReportSelect`) si se necesita filtrar por `promotionId` en "impacto sobre ventas".

### 4. Entregable
Plan con archivos exactos, props/params, mapeo de datos a gráfico, integración a dashboardTabs y AdminDashboardPage. Mantener estilo idéntico a reportes existentes.
