import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { PedidoEstado } from "../types/pedido";

/**
 * Estado de pedido expuesto por el catálogo configurable
 * (GET /api/order-statuses).
 *
 * El catálogo incluye los estados inactivos (isActive: false): un pedido
 * puede estar en uno de ellos, y si se ocultaran del catálogo la UI no
 * tendría sus transiciones y el pedido quedaría trabado. Lo que sí se
 * filtra con isActive son los usos de "alta": filtros y pasos del flujo.
 */
export interface OrderStatusDto {
  id: string;
  name: string;
  color: string | null;
  sortOrder: number;
  isTerminal: boolean;
  isCancellation: boolean;
  clientCancellable: boolean;
  isActive: boolean;
  /** Estado en el que nacen los pedidos nuevos. */
  isInitial: boolean;
  /** Estado que cuenta como entrega completada en reportes. */
  isCompleted: boolean;
  /** Estado que recalcula el ETA al salir a la calle. */
  triggersDeliveryEta: boolean;
  /** Borrado lógico: no se ofrece, pero resuelve pedidos e historiales viejos. */
  isArchived: boolean;
  /** Nombres de los estados alcanzables desde este. */
  transitions: string[];
}

/** Versión admin del DTO: incluye los flags de negocio y sistema. */
export interface AdminOrderStatusDto extends OrderStatusDto {
  countsAsSale: boolean;
  isSystem: boolean;
  archivedAt: string | null;
  /** Referencias actuales a este estado (pedidos e historial). */
  usage?: { orders: number; histories: number };
}

/**
 * Catálogo por defecto: replica los 8 estados históricos y es la ÚNICA
 * definición de estados del frontend. El catálogo real siempre viene de
 * `GET /api/order-statuses`; este fallback cubre tests, red caída o respuesta
 * vacía para que la UI se comporte igual que antes de la configuración
 * dinámica.
 */
export const FALLBACK_ORDER_STATUSES: OrderStatusDto[] = [
  {
    id: "fallback-0",
    name: "Pendiente",
    color: null,
    sortOrder: 0,
    isTerminal: false,
    isCancellation: false,
    clientCancellable: true,
    isActive: true,
    isInitial: true,
    isCompleted: false,
    triggersDeliveryEta: false,
    isArchived: false,
    transitions: ["Confirmado", "Cancelado"],
  },
  {
    id: "fallback-1",
    name: "Confirmado",
    color: null,
    sortOrder: 1,
    isTerminal: false,
    isCancellation: false,
    clientCancellable: true,
    isActive: true,
    isInitial: false,
    isCompleted: false,
    triggersDeliveryEta: false,
    isArchived: false,
    transitions: ["En preparación", "Cancelado"],
  },
  {
    id: "fallback-2",
    name: "En preparación",
    color: null,
    sortOrder: 2,
    isTerminal: false,
    isCancellation: false,
    clientCancellable: false,
    isActive: true,
    isInitial: false,
    isCompleted: false,
    triggersDeliveryEta: false,
    isArchived: false,
    transitions: ["Listo para entregar", "Cancelado"],
  },
  {
    id: "fallback-3",
    name: "Listo para entregar",
    color: null,
    sortOrder: 3,
    isTerminal: false,
    isCancellation: false,
    clientCancellable: false,
    isActive: true,
    isInitial: false,
    isCompleted: false,
    triggersDeliveryEta: false,
    isArchived: false,
    transitions: ["Despachado", "Cancelado"],
  },
  {
    id: "fallback-4",
    name: "Despachado",
    color: null,
    sortOrder: 4,
    isTerminal: false,
    isCancellation: false,
    clientCancellable: false,
    isActive: true,
    isInitial: false,
    isCompleted: false,
    triggersDeliveryEta: false,
    isArchived: false,
    transitions: ["En camino", "Cancelado"],
  },
  {
    id: "fallback-5",
    name: "En camino",
    color: null,
    sortOrder: 5,
    isTerminal: false,
    isCancellation: false,
    clientCancellable: false,
    isActive: true,
    isInitial: false,
    isCompleted: false,
    triggersDeliveryEta: true,
    isArchived: false,
    transitions: ["Entregado"],
  },
  {
    id: "fallback-6",
    name: "Entregado",
    color: null,
    sortOrder: 6,
    isTerminal: true,
    isCancellation: false,
    clientCancellable: false,
    isActive: true,
    isInitial: false,
    isCompleted: true,
    triggersDeliveryEta: false,
    isArchived: false,
    transitions: [],
  },
  {
    id: "fallback-7",
    name: "Cancelado",
    color: null,
    sortOrder: 7,
    isTerminal: true,
    isCancellation: true,
    clientCancellable: false,
    isActive: true,
    isInitial: false,
    isCompleted: false,
    triggersDeliveryEta: false,
    isArchived: false,
    transitions: [],
  },
];

const toDto = (raw: Record<string, unknown>): OrderStatusDto => ({
  id: String(raw.id),
  name: String(raw.name),
  color: (raw.color as string | null) ?? null,
  sortOrder: Number(raw.sortOrder ?? 0),
  isTerminal: Boolean(raw.isTerminal),
  isCancellation: Boolean(raw.isCancellation),
  clientCancellable: Boolean(raw.clientCancellable),
  isActive: Boolean(raw.isActive),
  isInitial: Boolean(raw.isInitial),
  isCompleted: Boolean(raw.isCompleted),
  triggersDeliveryEta: Boolean(raw.triggersDeliveryEta),
  isArchived: Boolean(raw.isArchived),
  transitions: Array.isArray(raw.transitions)
    ? (raw.transitions as string[]).map(String)
    : [],
});

const toAdminDto = (raw: Record<string, unknown>): AdminOrderStatusDto => {
  const usage = raw.usage as
    | { orders?: unknown; histories?: unknown }
    | undefined;
  return {
    ...toDto(raw),
    countsAsSale: Boolean(raw.countsAsSale),
    isSystem: Boolean(raw.isSystem),
    archivedAt: (raw.archivedAt as string | null) ?? null,
    ...(usage
      ? {
          usage: {
            orders: Number(usage.orders ?? 0),
            histories: Number(usage.histories ?? 0),
          },
        }
      : {}),
  };
};

/**
 * Catálogo público de estados. Nunca falla: si el request no responde o la
 * lista viene vacía se usan los estados por defecto, así los componentes
 * siempre tienen datos y los tests siguen cubriendo el comportamiento base.
 */
export function useOrderStatuses() {
  return useQuery({
    queryKey: ["orderStatuses"],
    queryFn: async () => {
      try {
        const response = await api.get<{ data: Record<string, unknown>[] }>(
          "/order-statuses",
        );
        const list = response.data.data ?? [];
        return list.length ? list.map(toDto) : FALLBACK_ORDER_STATUSES;
      } catch {
        return FALLBACK_ORDER_STATUSES;
      }
    },
    placeholderData: FALLBACK_ORDER_STATUSES,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

// ---------------------------------------------------------------------------
// Helpers (operan sobre un catálogo; usan el fallback si no reciben uno)
// ---------------------------------------------------------------------------

export const getOrderStatusByName = (
  name: string,
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): OrderStatusDto | undefined => statuses.find((s) => s.name === name);

/** name -> estados destino permitidos. */
export const getTransitionsMap = (
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): Map<string, PedidoEstado[]> => {
  const map = new Map<string, PedidoEstado[]>();
  for (const s of statuses) map.set(s.name, s.transitions);
  return map;
};

/**
 * Flujo lineal del timeline: solo los estados activos que no son
 * cancelación. Los inactivos quedan fuera porque son un paso que ya no se
 * ofrece, aunque si un pedido está parado en uno, el componente lo muestra
 * igual aparte (ver OrderStatusTimeline).
 */
export const getFlowEstados = (
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): PedidoEstado[] =>
  statuses
    .filter((s) => s.isActive && !s.isArchived && !s.isCancellation)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => s.name);

/** Estados que disparan el ETA al entrar en ellos. */
export const getDeliveryEtaEstados = (
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): string[] =>
  statuses.filter((s) => s.triggersDeliveryEta).map((s) => s.name);

export const isTerminalEstado = (
  name: string,
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): boolean => getOrderStatusByName(name, statuses)?.isTerminal ?? false;

export const isCancellationEstado = (
  name: string,
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): boolean => getOrderStatusByName(name, statuses)?.isCancellation ?? false;

export const isClientCancellableEstado = (
  name: string,
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): boolean =>
  getOrderStatusByName(name, statuses)?.clientCancellable ?? false;

/**
 * Siguiente estado del avance lineal para el panel de administración: la
 * primera transición permitida que no es una cancelación. null si no hay.
 */
export const getAdvanceTargetEstado = (
  name: string,
  statuses: OrderStatusDto[] = FALLBACK_ORDER_STATUSES,
): PedidoEstado | null => {
  const status = getOrderStatusByName(name, statuses);
  if (!status) return null;
  const target = status.transitions.find(
    (t) => !isCancellationEstado(t, statuses),
  );
  return target ?? null;
};

// ---------------------------------------------------------------------------
// Hooks que combinan el catálogo con helpers
// ---------------------------------------------------------------------------

/** Transiciones permitidas desde cada estado (para el detalle admin). */
export function useTransitionsMap() {
  const { data } = useOrderStatuses();
  return getTransitionsMap(data ?? FALLBACK_ORDER_STATUSES);
}

/** Estados cancelables por el cliente. */
export function useClientCancellableEstados() {
  const { data } = useOrderStatuses();
  const names = new Set(
    (data ?? FALLBACK_ORDER_STATUSES)
      .filter((s) => s.clientCancellable)
      .map((s) => s.name),
  );
  return (name: string): boolean => names.has(name);
}

/** Estados terminales (Entregado/Cancelado por defecto). */
export function useTerminalEstados() {
  const { data } = useOrderStatuses();
  const names = new Set(
    (data ?? FALLBACK_ORDER_STATUSES).filter((s) => s.isTerminal).map((s) => s.name),
  );
  return (name: string): boolean => names.has(name);
}

/** Estados marcados como cancelación (para la rama del timeline). */
export function useCancellationEstados() {
  const { data } = useOrderStatuses();
  const names = new Set(
    (data ?? FALLBACK_ORDER_STATUSES)
      .filter((s) => s.isCancellation)
      .map((s) => s.name),
  );
  return (name: string): boolean => names.has(name);
}

/** Avance lineal para la tabla admin (primer destino no-cancelación). */
export function useAdvanceTarget() {
  const { data } = useOrderStatuses();
  const statuses = data ?? FALLBACK_ORDER_STATUSES;
  return (name: string): PedidoEstado | null =>
    getAdvanceTargetEstado(name, statuses);
}

// ---------------------------------------------------------------------------
// Admin: CRUD de estados configurables
// ---------------------------------------------------------------------------

export function useAdminOrderStatuses() {
  return useQuery({
    queryKey: ["adminOrderStatuses"],
    queryFn: () =>
      api
        .get<{ data: Record<string, unknown>[] }>("/admin/order-statuses")
        .then((response) => response.data.data.map(toAdminDto)),
    staleTime: 0,
  });
}

export function useOrderStatus(id: string) {
  return useQuery({
    queryKey: ["adminOrderStatus", id],
    queryFn: () =>
      api
        .get<{ data: Record<string, unknown> }>(
          `/admin/order-statuses/${id}`,
        )
        .then((response) => toAdminDto(response.data.data)),
    enabled: Boolean(id),
    retry: false,
  });
}

export interface OrderStatusPayload {
  name: string;
  color?: string | null;
  sortOrder?: number;
  isTerminal?: boolean;
  isCancellation?: boolean;
  countsAsSale?: boolean;
  clientCancellable?: boolean;
  isActive?: boolean;
  isInitial?: boolean;
  isCompleted?: boolean;
  triggersDeliveryEta?: boolean;
  transitions?: string[];
}

const invalidateCatalog = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["adminOrderStatuses"] });
  qc.invalidateQueries({ queryKey: ["adminOrderStatus"] });
  // El catálogo público alimenta timeline, filtros y detalle de pedidos.
  qc.invalidateQueries({ queryKey: ["orderStatuses"] });
};

export function useCreateOrderStatusConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: OrderStatusPayload) =>
      api
        .post<{ data: AdminOrderStatusDto }>("/admin/order-statuses", payload)
        .then((response) => response.data.data),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useUpdateOrderStatusConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: { id: string } & Partial<OrderStatusPayload>) =>
      api
        .patch<{ data: AdminOrderStatusDto }>(
          `/admin/order-statuses/${id}`,
          payload,
        )
        .then((response) => response.data.data),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useSetOrderStatusActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api
        .patch<{ data: AdminOrderStatusDto }>(
          `/admin/order-statuses/${id}/status`,
          { isActive },
        )
        .then((response) => response.data.data),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useDeleteOrderStatusConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.delete(`/admin/order-statuses/${id}`),
    onSuccess: () => invalidateCatalog(qc),
  });
}

/** Restaura un estado archivado (borrado lógico reversible). */
export function useRestoreOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api
        .post<{ data: AdminOrderStatusDto }>(
          `/admin/order-statuses/${id}/restore`,
        )
        .then((response) => response.data.data),
    onSuccess: () => invalidateCatalog(qc),
  });
}
