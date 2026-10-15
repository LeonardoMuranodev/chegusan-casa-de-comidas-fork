import { Op } from 'sequelize';
import { Order, OrderStatus, OrderStatusTransition, StatusHistory } from '../models';
import { ApiError } from '../utils/ApiError';
import {
  ORDER_STATUSES,
  ORDER_STATUS_TRANSITIONS,
  CLIENT_CANCELLABLE_STATUSES,
  NON_SALE_ORDER_STATUSES,
} from '../schemas/order.schema';
import type {
  CreateOrderStatusInput,
  SetOrderStatusActiveInput,
  UpdateOrderStatusInput,
} from '../schemas/orderStatus.schema';

export interface OrderStatusDto {
  id: string;
  name: string;
  color: string | null;
  sortOrder: number;
  isTerminal: boolean;
  isCancellation: boolean;
  countsAsSale: boolean;
  clientCancellable: boolean;
  isSystem: boolean;
  isActive: boolean;
  /** Nombres de los estados alcanzables desde este (orden del catálogo). */
  transitions?: string[];
}

/**
 * Catálogo de estados de pedido: fuente única de verdad en runtime.
 *
 * Se cachea en módulo (TTL corto) porque cada request de pedidos lo consulta
 * y la configuración sólo cambia desde el panel de administración, que
 * invalida la caché explícitamente.
 */
export interface OrderStatusConfig {
  statuses: OrderStatusDto[];
  /** name -> dto (incluye inactivos para diagnóstico). */
  byName: Map<string, OrderStatusDto>;
  /** name -> nombres de estados destino válidos. */
  transitions: Map<string, string[]>;
  /** Estados que no cuentan como venta. */
  nonSale: string[];
  /** Estados desde los que el cliente puede cancelar. */
  clientCancellable: string[];
  /** Estados del flujo lineal (excluye la rama de cancelación). */
  flow: string[];
}

const CACHE_TTL_MS = 30_000;
let cache: { value: OrderStatusConfig; loadedAt: number } | null = null;

/**
 * Config por defecto: replica los valores hardcodeados históricos.
 * Es el fallback para BD sin migrar/sembrar (tests usan sync({force:true}) sin
 * seeders) y garantiza que el comportamiento sea idéntico al actual.
 */
const buildFallbackConfig = (): OrderStatusDto[] =>
  ORDER_STATUSES.map((name, index) => ({
    id: `fallback-${index}`,
    name,
    color: null,
    sortOrder: index,
    isTerminal: (ORDER_STATUS_TRANSITIONS[name] ?? []).length === 0,
    isCancellation: NON_SALE_ORDER_STATUSES.includes(name),
    countsAsSale: !NON_SALE_ORDER_STATUSES.includes(name),
    clientCancellable: CLIENT_CANCELLABLE_STATUSES.includes(name),
    isSystem: true,
    isActive: true,
  }));

const buildConfig = (statuses: OrderStatusDto[], transitionPairs: [string, string][]): OrderStatusConfig => {
  const byName = new Map(statuses.map((s) => [s.name, s]));
  const transitions = new Map<string, string[]>();
  for (const s of statuses) transitions.set(s.name, []);
  const orderIndex = new Map(statuses.map((s, i) => [s.name, i]));
  for (const [from, to] of transitionPairs) {
    if (!transitions.has(from)) transitions.set(from, []);
    transitions.get(from)!.push(to);
  }
  for (const targets of transitions.values()) {
    targets.sort((a, b) => (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0));
  }

  const flow = statuses
    .filter((s) => s.isActive && !s.isCancellation)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => s.name);

  return {
    statuses,
    byName,
    transitions,
    nonSale: statuses.filter((s) => !s.countsAsSale).map((s) => s.name),
    clientCancellable: statuses.filter((s) => s.clientCancellable).map((s) => s.name),
    flow,
  };
};

const loadConfig = async (): Promise<OrderStatusConfig> => {
  const rows = await OrderStatus.findAll({
    order: [
      ['sortOrder', 'ASC'],
      ['name', 'ASC'],
    ],
  });

  // BD sin sembrar (tests / entorno sin migraciones): catálogo histórico.
  if (rows.length === 0) {
    const fallback = buildFallbackConfig();
    return buildConfig(
      fallback,
      ORDER_STATUSES.flatMap((from) =>
        (ORDER_STATUS_TRANSITIONS[from] ?? []).map((to) => [from, to] as [string, string]),
      ),
    );
  }

  const pairs = await OrderStatusTransition.findAll();
  const byId = new Map(rows.map((r) => [r.id, r.name]));
  const transitionPairs: [string, string][] = [];
  for (const t of pairs) {
    const from = byId.get(t.fromStatusId);
    const to = byId.get(t.toStatusId);
    if (from && to) transitionPairs.push([from, to]);
  }

  return buildConfig(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      sortOrder: r.sortOrder,
      isTerminal: r.isTerminal,
      isCancellation: r.isCancellation,
      countsAsSale: r.countsAsSale,
      clientCancellable: r.clientCancellable,
      isSystem: r.isSystem,
      isActive: r.isActive,
    })),
    transitionPairs,
  );
};

export const getOrderStatusConfig = async (force = false): Promise<OrderStatusConfig> => {
  if (!force && cache && Date.now() - cache.loadedAt < CACHE_TTL_MS) return cache.value;
  const value = await loadConfig();
  cache = { value, loadedAt: Date.now() };
  return value;
};

/** Debe llamarse después de cualquier mutación del catálogo. */
export const invalidateOrderStatusCache = (): void => {
  cache = null;
};

// ---------------------------------------------------------------------------
// CRUD (panel de administración)
// ---------------------------------------------------------------------------

const toDto = async (status: OrderStatus, config: OrderStatusConfig): Promise<OrderStatusDto> => ({
  id: status.id,
  name: status.name,
  color: status.color,
  sortOrder: status.sortOrder,
  isTerminal: status.isTerminal,
  isCancellation: status.isCancellation,
  countsAsSale: status.countsAsSale,
  clientCancellable: status.clientCancellable,
  isSystem: status.isSystem,
  isActive: status.isActive,
  transitions: config.transitions.get(status.name) ?? [],
});

export const listOrderStatuses = async (): Promise<OrderStatusDto[]> => {
  const config = await getOrderStatusConfig();
  const rows = await OrderStatus.findAll({
    order: [
      ['sortOrder', 'ASC'],
      ['name', 'ASC'],
    ],
  });
  return Promise.all(rows.map((r) => toDto(r, config)));
};

export const getOrderStatusById = async (id: string): Promise<OrderStatusDto> => {
  const status = await OrderStatus.findByPk(id);
  if (!status) throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);
  return toDto(status, await getOrderStatusConfig());
};

/**
 * Valida que `transitions` referencie estados existentes y que no incluya
 * al propio estado. Devuelve los ids, o lanza 404 si alguno no existe.
 */
const resolveTransitionIds = async (
  fromId: string,
  transitions: string[] | undefined,
): Promise<string[] | undefined> => {
  if (transitions === undefined) return undefined;
  const targets = await OrderStatus.findAll({ where: { name: { [Op.in]: transitions } } });
  const found = new Map(targets.map((t) => [t.name, t.id]));
  const missing = transitions.filter((t) => !found.has(t));
  if (missing.length) {
    throw new ApiError(
      'ORDER_STATUS_NOT_FOUND',
      `Estados de destino inexistentes: ${missing.join(', ')}.`,
      404,
    );
  }
  return transitions.map((t) => found.get(t)!).filter((id) => id !== fromId);
};

const replaceTransitions = async (fromId: string, toIds: string[]): Promise<void> => {
  await OrderStatusTransition.destroy({ where: { fromStatusId: fromId } });
  if (toIds.length) {
    await OrderStatusTransition.bulkCreate(
      toIds.map((toStatusId) => ({ fromStatusId: fromId, toStatusId: toStatusId })),
    );
  }
};

export const createOrderStatus = async (input: CreateOrderStatusInput): Promise<OrderStatusDto> => {
  const status = await OrderStatus.create({
    name: input.name,
    color: input.color ?? null,
    sortOrder: input.sortOrder ?? 0,
    isTerminal: input.isTerminal ?? false,
    isCancellation: input.isCancellation ?? false,
    countsAsSale: input.countsAsSale ?? true,
    clientCancellable: input.clientCancellable ?? false,
    isActive: input.isActive ?? true,
  });

  if (input.transitions) {
    const toIds = await resolveTransitionIds(status.id, input.transitions);
    if (toIds) await replaceTransitions(status.id, toIds);
  }

  invalidateOrderStatusCache();
  return getOrderStatusById(status.id);
};

export const updateOrderStatus = async (
  id: string,
  input: UpdateOrderStatusInput,
): Promise<OrderStatusDto> => {
  const status = await OrderStatus.findByPk(id);
  if (!status) throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);

  if (input.name !== undefined && input.name !== status.name) {
    if (status.isSystem) {
      throw new ApiError(
        'ORDER_STATUS_SYSTEM_IMMUTABLE',
        'Los estados del sistema no se pueden renombrar: sus nombres se usan en pedidos e historiales existentes.',
        400,
      );
    }
    status.name = input.name;
  }
  if (input.color !== undefined) status.color = input.color;
  if (input.sortOrder !== undefined) status.sortOrder = input.sortOrder;
  if (input.isTerminal !== undefined) status.isTerminal = input.isTerminal;
  if (input.isCancellation !== undefined) status.isCancellation = input.isCancellation;
  if (input.countsAsSale !== undefined) status.countsAsSale = input.countsAsSale;
  if (input.clientCancellable !== undefined) status.clientCancellable = input.clientCancellable;
  if (input.isActive !== undefined) status.isActive = input.isActive;
  await status.save();

  if (input.transitions !== undefined) {
    const toIds = await resolveTransitionIds(status.id, input.transitions);
    if (toIds) await replaceTransitions(status.id, toIds);
  }

  invalidateOrderStatusCache();
  return getOrderStatusById(status.id);
};

export const setOrderStatusActive = async (
  id: string,
  input: SetOrderStatusActiveInput,
): Promise<OrderStatusDto> => {
  const status = await OrderStatus.findByPk(id);
  if (!status) throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);
  status.isActive = input.isActive;
  await status.save();
  invalidateOrderStatusCache();
  return getOrderStatusById(status.id);
};

/**
 * Borrado físico sólo de estados que ningún pedido usa. Para el resto la
 * alternativa es desactivarlo, así el histórico no queda con un nombre
 * sin catálogo.
 */
export const removeOrderStatus = async (id: string): Promise<void> => {
  const status = await OrderStatus.findByPk(id);
  if (!status) throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);

  const [orderCount, historyCount] = await Promise.all([
    Order.count({ where: { currentStatus: status.name } }),
    StatusHistory.count({ where: { status: status.name } }),
  ]);
  if (orderCount > 0 || historyCount > 0) {
    throw new ApiError(
      'ORDER_STATUS_IN_USE',
      `'${status.name}' está en uso por ${orderCount} pedido(s) y ${historyCount} registro(s) de historial. Desactivalo en lugar de borrarlo.`,
      400,
    );
  }

  await status.destroy();
  invalidateOrderStatusCache();
};
