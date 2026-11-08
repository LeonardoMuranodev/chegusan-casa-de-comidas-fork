import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api } from "./api";
import type { Paginated } from "../types/user";
import type { PedidoEstado } from "../types/pedido";
import type { ProductOptionType } from "../types/product";

export const ORDER_STATUS_TRANSITIONS: Record<PedidoEstado, PedidoEstado[]> = {
  Pendiente: ["Confirmado", "Cancelado"],
  Confirmado: ["En preparación", "Cancelado"],
  "En preparación": ["Listo para entregar", "Cancelado"],
  "Listo para entregar": ["Despachado", "Cancelado"],
  Despachado: ["En camino", "Cancelado"],
  "En camino": ["Entregado"],
  Entregado: [],
  Cancelado: [],
};

export const ORDER_STATUS_FLOW: PedidoEstado[] = [
  "Pendiente",
  "Confirmado",
  "En preparación",
  "Listo para entregar",
  "Despachado",
  "En camino",
  "Entregado",
];

export const ORDER_STATUSES: PedidoEstado[] = [...ORDER_STATUS_FLOW, "Cancelado"];

/**
 * Estados en los que el cliente (dueño del pedido) puede cancelarlo.
 * Espejo de CLIENT_CANCELLABLE_STATUSES del backend: a partir de
 * "En preparación" la cancelación queda en manos del administrador.
 */
export const CLIENT_CANCELLABLE_STATUSES: PedidoEstado[] = [
  "Pendiente",
  "Confirmado",
];

export const isClientCancellable = (estado: PedidoEstado): boolean =>
  CLIENT_CANCELLABLE_STATUSES.includes(estado);

export const isPedidoEstado = (value: string): value is PedidoEstado =>
  (ORDER_STATUSES as string[]).includes(value);

/**
 * Siguiente estado del flujo lineal (avance normal, nunca Cancelado).
 * Devuelve null en estados terminales (Entregado, Cancelado) o desconocidos.
 */
export function getNextFlowState(status: PedidoEstado): PedidoEstado | null {
  const index = ORDER_STATUS_FLOW.indexOf(status);
  if (index === -1 || index === ORDER_STATUS_FLOW.length - 1) return null;
  return ORDER_STATUS_FLOW[index + 1];
}

export interface AppliedPromotionDto {
  id: string;
  promotionId: string | null;
  promotionName: string;
  promotionType: string;
  discountPercent: number | null;
  discountAmount: number;
  source: "line" | "combo";
  units: number;
}

export interface OrderDto {
  id: string;
  total: number;
  discount: number;
  currentStatus: PedidoEstado;
  /** Motivo de cancelación; cadena vacía cuando el pedido no fue cancelado. */
  cancellationReason?: string;
  /** Observación libre del cliente para todo el pedido; null si no dejó ninguna. */
  observations?: string | null;
  paymentMethod: string | null;
  creationDate: string;
  estimatedPrepMin?: number | null;
  estimatedTripMin?: number | null;
  estimatedDeliveryAt?: string | null;
  createdAt: string;
  updatedAt: string;
  branchId?: string;
  addressId?: string | null;
  deliveryAddress?: string | null;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  branch?: {
    id: string;
    name: string;
    street?: string | null;
    number?: string | null;
    city?: string | null;
    postalCode?: string | null;
    phone?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  user?: { id: string; first_name: string; last_name: string; email: string; address?: string | null } | null;
  orderDetails?: {
    id: string;
    quantity: number;
    unitPrice: number;
    product?: { id: string; name: string; price: number };
    /** Snapshot histórico: nombre y precio de las opciones al momento de la compra. */
    customizations?: {
      id?: string;
      optionId?: string | null;
      type: ProductOptionType;
      name: string;
      priceDelta: number;
    }[];
  }[];
  appliedPromotions?: AppliedPromotionDto[];
  statusHistories?: { id: string; status: PedidoEstado; dateTime: string }[];
}

export interface AdminOrderDto extends OrderDto {
  user?: { id: string; first_name: string; last_name: string; email: string; address?: string | null };
  branch?: {
    id: string;
    name: string;
    street?: string | null;
    number?: string | null;
    city?: string | null;
    postalCode?: string | null;
    phone?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
}

export interface AdminOrdersQuery {
  page?: number;
  limit?: number;
  status?: PedidoEstado;
  branchId?: string;
  search?: string;
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      items: {
        productId: string;
        quantity: number;
        optionIds?: string[];
      }[];
      observations?: string | null;
      paymentMethod?: string | null;
      branchId?: string | null;
      expectedBranchId?: string | null;
      addressId?: string | null;
      deliveryAddress?: string | null;
      couponCode?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      userId?: string | null;
    }) =>
      api.post<{ data: OrderDto }>("/orders", payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orderStats"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] });
      qc.invalidateQueries({ queryKey: ["birthday-status"] });
    },
  });
}

export function useOrders(page = 1, limit = 20, status?: string) {
  return useQuery({
    queryKey: ["orders", page, limit, status],
    queryFn: () =>
      api
        .get<{
          data: OrderDto[];
          pagination: unknown;
        }>("/orders", { params: { page, limit, status } })
        .then((response) => response.data),
    staleTime: 0,
    refetchInterval: 2000,
  });
}

export function useOrderStats() {
  return useQuery({
    queryKey: ["orderStats"],
    queryFn: () =>
      api
        .get<{
          data: {
            totalOrders: number;
            totalSpent: number;
            averageTicket: number;
            favoriteProduct: string;
          };
        }>("/orders/stats")
        .then((response) => response.data.data),
    refetchInterval: 2000,
  });
}

export interface TopProductDto {
  productId: string;
  name: string;
  revenue: number;
  totalQuantity: number;
}

export type TopProductsPeriod = "day" | "week" | "month";

export function useTopProducts(
  limit = 8,
  period?: TopProductsPeriod,
  month?: string,
  week?: number,
) {
  return useQuery({
    queryKey: ["topProducts", limit, period, month, week],
    queryFn: () =>
      api
        .get<{ data: TopProductDto[] }>("/orders/stats/top-products", {
          params: { limit, period, month, week },
        })
        .then((response) => response.data.data),
    refetchInterval: 2000,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["order", id],
    queryFn: () =>
      api.get<{ data: OrderDto }>(`/orders/${id}`).then((response) => response.data.data),
    enabled: Boolean(id),
    retry: (count, err) => {
      if (err instanceof ApiError && (err.status === 404 || err.status === 403)) return false;
      return count < 2;
    },
    refetchInterval: 2000,
  });
}

export interface EstimatePreviewItem {
  productId: string;
  quantity: number;
}

export interface EstimatePreviewDto {
  branchId: string;
  branchName?: string;
  prepMinutes: number;
  tripMinutes: number | null;
  totalMinutes: number;
  estimatedDeliveryAt: string;
}

// Estimación de entrega sin crear el pedido. El caller debounced los
// parámetros para no spamear al backend en cada keystroke.
export function useEstimatePreview(
  items: EstimatePreviewItem[],
  deliveryAddress?: string | null,
  enabled = true,
) {
  const trimmed = (deliveryAddress ?? "").trim();
  const address = trimmed.length >= 5 ? trimmed : undefined;
  return useQuery({
    queryKey: ["estimatePreview", items, address],
    queryFn: () =>
      api
        .post<{ data: EstimatePreviewDto }>("/orders/estimate-preview", {
          items,
          deliveryAddress: address,
        })
        .then((response) => response.data.data),
    enabled: enabled && items.length > 0,
    staleTime: 30_000,
    retry: false,
  });
}

export function useAdminOrders(query: AdminOrdersQuery = {}) {
  const { page = 1, limit = 20, status, branchId, search } = query;
  return useQuery({
    queryKey: ["adminOrders", page, limit, status, branchId, search],
    queryFn: () =>
      api
        .get<Paginated<AdminOrderDto>>("/orders", {
          params: { page, limit, status, branchId, search },
        })
        .then((response) => response.data),
    staleTime: 0,
    refetchInterval: 2000,
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: PedidoEstado;
      /** Obligatorio sólo cuando `status` es Cancelado (15-250 caracteres). */
      reason?: string;
    }) =>
      api
        .patch<{ data: OrderDto }>(`/admin/orders/${id}/status`, {
          status,
          ...(reason ? { reason } : {}),
        })
        .then((response) => response.data.data),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ["order", order.id] });
      qc.invalidateQueries({ queryKey: ["adminOrders"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orderStats"] });
      qc.invalidateQueries({ queryKey: ["reports", "orders"] });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api
        .patch<{ data: OrderDto }>(`/orders/${id}/cancel`, { reason })
        .then((response) => response.data.data),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ["order", order.id] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orderStats"] });
      qc.invalidateQueries({ queryKey: ["adminOrders"] });
      qc.invalidateQueries({ queryKey: ["reports", "orders"] });
      // La cancelación devuelve stock, así que el catálogo puede quedar desactualizado.
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] });
    },
  });
}
