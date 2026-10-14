# Reportes de Promociones — Backend (Juan)

## PROMPT 1 — (Modo Plan) Implementar reportes de promociones en backend

Implementar los reportes de promociones siguiendo exactamente la estructura y convenciones del archivo `reportes.md` (reutilizar lo compartido, NO crear rutas fuera del prefijo propio).

### 1. Alcance
Reportes a implementar para el dominio **Promociones** (`/admin/reports/promotions/...`), con dos reportes solicitados:
- **Promociones más utilizadas** (`more-used`)
- **Impacto sobre las ventas de una promoción** (`sales-impact`)

Usar el util compartido `backend/src/utils/reportPeriod.ts` (`ReportPeriod`, `resolveMonthRange`, `buildPeriodFilter`) y el fragmento `periodQueryFragment` de `backend/src/schemas/reports/period.schema.ts`. No duplicar lógica de fechas.

### 2. Archivos a crear/modificar (backend)
- `backend/src/schemas/reports/promotions.schema.ts` — validar query params con `z.object({ ...periodQueryFragment, page?, limit?, ...filtrosPropios })`. Exportar tipos inferidos.
- `backend/src/schemas/reports/index.ts` — re-exportar.
- `backend/src/services/reports/promotions.reports.ts` — lógica con Sequelize. Usar nombres físicos (`promotion_id`, `order_id`) y tener en cuenta `underscored: true`.
- `backend/src/services/reports/index.ts` — re-exportar.
- `backend/src/controllers/reports/promotions.controller.ts` — delegar a service.
- `backend/src/controllers/reports/index.ts` — re-exportar.
- `backend/src/routes/admin.routes.ts` — **UN SOLO bloque comentado** `# ── Reports: Promotions ──` con rutas bajo `/reports/promotions/...`. No tocar otros bloques.

### 3. Rutas
- `GET /more-used` — ordenado por cantidad de usos (pedidos con `promotionId` no nulo). Soporta `period`, `month`, `week` vía `buildPeriodFilter`. Paginación si aplica.
- `GET /sales-impact` — requiere/opcional `promotionId` + período. Métricas: pedidos con promo, total bruto, descuento total, total neto/afectado, % de impacto. Usar `SUM/COUNT`.

### 4. Requisitos técnicos
- Usar SIEMPRE `buildPeriodFilter`. No hardcodear rangos.
- Usar `sequelize.col()` con nombres físicos al agrupar con joins. Evitar ambigüedad.
- Consistencia con otros reportes. No modificar compartidos.

### 5. Entregable
Plan con archivos exactos, consultas Sequelize propuestas (groupBy/joins/filtros), schemas y bloque de rutas. Dividir en pasos commiteables.
