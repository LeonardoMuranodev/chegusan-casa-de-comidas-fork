import type { TabOption } from "../../ui/Tabs";

export const DASHBOARD_TABS: TabOption[] = [
  { id: "stock-bajo", label: "Stock bajo" },
  { id: "sin-stock", label: "Sin stock" },
  { id: "top-facturacion", label: "Mayor facturación" },
  { id: "mas-vendidos", label: "Más vendidos" },
  { id: "menos-vendidos", label: "Menos vendidos" },
];

export const BRANCH_DASHBOARD_TABS: TabOption[] = [
  { id: "sucursales-ventas", label: "Ventas por sucursal" },
  { id: "sucursales-productos", label: "Productos por sucursal" },
  { id: "sucursales-atendidos", label: "Pedidos atendidos" },
];

export const PROMOTIONS_DASHBOARD_TABS: TabOption[] = [
  { id: "promociones-mas-utilizadas", label: "Más populares" },
  { id: "promociones-mayor-ingreso", label: "Mayor ingreso" },
  { id: "promociones-menos-elegidas", label: "Menos elegidas" },
  { id: "promociones-impacto-ventas", label: "Impacto en ventas" },
];

export const ORDERS_DASHBOARD_TABS: TabOption[] = [
  { id: "pedidos-por-sucursal", label: "Por sucursal" },
  { id: "pedidos-por-dia", label: "Por día" },
  { id: "pedidos-por-estado", label: "Por estado" },
  { id: "pedidos-tiempo-entrega", label: "Tiempo de entrega" },
  { id: "pedidos-tiempos-estado", label: "Tiempos por estado" },
  { id: "pedidos-cancelados", label: "Cancelados" },
];

export const CUSTOMERS_DASHBOARD_TABS: TabOption[] = [
  { id: "clientes-resumen", label: "Resumen" },
  { id: "clientes-ranking", label: "Ranking" },
  { id: "clientes-actividad", label: "Días y horarios" },
  { id: "clientes-preferencias", label: "Preferencias" },
  { id: "clientes-inactivos", label: "Inactivos" },
];
