import { Op, Transaction, col, fn } from 'sequelize';
import {
  Order,
  OrderStatus,
  OrderStatusTransition,
  StatusHistory,
  sequelize,
} from '../models';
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

export interface OrderStatusUsage {
  orders: number;
  histories: number;
}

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
  /** Estado en el que nacen los pedidos nuevos. */
  isInitial: boolean;
  /** Estado que cuenta como entrega completada en reportes. */
  isCompleted: boolean;
  /** Estado que recalcula el ETA al salir a la calle. */
  triggersDeliveryEta: boolean;
  /** Borrado lógico: no se ofrece, pero resuelve pedidos/historiales viejos. */
  isArchived: boolean;
  archivedAt: string | null;
  /** Nombres de los estados alcanzables desde este (orden del catálogo). */
  transitions?: string[];
  /** Sólo en el DTO admin: referencias actuales a este estado. */
  usage?: OrderStatusUsage;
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
  /** name -> dto (incluye inactivos y archivados para diagnóstico). */
  byName: Map<string, OrderStatusDto>;
  /** name -> nombres de estados destino válidos. */
  transitions: Map<string, string[]>;
  /** Estados que no cuentan como venta. */
  nonSale: string[];
  /** Estados desde los que el cliente puede cancelar. */
  clientCancellable: string[];
  /** Estados del flujo lineal (excluye la rama de cancelación y archivados). */
  flow: string[];
  /** Estado inicial activo (o el primero del flujo como fallback). */
  initial: OrderStatusDto | null;
  /** Primer destino no-cancelación del inicial (auto-confirmación histórica). */
  confirmed: OrderStatusDto | null;
  /** Nombres de todos los estados completados (incluye históricos). */
  completed: string[];
  /** Nombres de todos los estados de cancelación (incluye históricos). */
  cancellations: string[];
  /** Estado de cancelación preferido para nuevas cancelaciones. */
  cancellation: OrderStatusDto | null;
  /** Nombres de los estados que disparan el recálculo de ETA. */
  deliveryEta: string[];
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
    isInitial: name === 'Pendiente',
    isCompleted:
      (ORDER_STATUS_TRANSITIONS[name] ?? []).length === 0 &&
      !NON_SALE_ORDER_STATUSES.includes(name),
    triggersDeliveryEta: name === 'En camino',
    isArchived: false,
    archivedAt: null,
  }));

const buildConfig = (
  statuses: OrderStatusDto[],
  transitionPairs: [string, string][],
): OrderStatusConfig => {
  const byName = new Map(statuses.map((s) => [s.name, s]));
  const transitions = new Map<string, string[]>();
  for (const s of statuses) transitions.set(s.name, []);
  const orderIndex = new Map(statuses.map((s, i) => [s.name, i]));
  for (const [from, to] of transitionPairs) {
    // Un estado archivado no se ofrece como destino nuevo. Sus transiciones
    // salientes sí se conservan: si un pedido quedó parado ahí debe poder
    // avanzar. Al restaurarlo, las entradas vuelven a aparecer.
    if (byName.get(to)?.isArchived) continue;
    if (!transitions.has(from)) transitions.set(from, []);
    transitions.get(from)!.push(to);
  }
  for (const targets of transitions.values()) {
    targets.sort((a, b) => (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0));
  }

  const isUsable = (s: OrderStatusDto) => s.isActive && !s.isArchived;
  const flow = statuses
    .filter((s) => isUsable(s) && !s.isCancellation)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => s.name);

  const initial =
    statuses.find((s) => s.isInitial && isUsable(s)) ??
    statuses.find((s) => isUsable(s) && !s.isCancellation) ??
    null;

  const confirmed = initial
    ? (transitions.get(initial.name) ?? [])
        .map((name) => byName.get(name))
        .find((s): s is OrderStatusDto => s !== undefined && !s.isCancellation) ?? null
    : null;

  const cancellations = statuses.filter((s) => s.isCancellation).map((s) => s.name);
  const cancellation =
    statuses.find((s) => s.isCancellation && isUsable(s)) ??
    statuses.find((s) => s.isCancellation) ??
    null;

  return {
    statuses,
    byName,
    transitions,
    nonSale: statuses.filter((s) => !s.countsAsSale).map((s) => s.name),
    clientCancellable: statuses
      .filter((s) => s.clientCancellable)
      .map((s) => s.name),
    flow,
    initial,
    confirmed,
    completed: statuses.filter((s) => s.isCompleted).map((s) => s.name),
    cancellations,
    cancellation,
    deliveryEta: statuses
      .filter((s) => s.triggersDeliveryEta)
      .map((s) => s.name),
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
      isInitial: r.isInitial,
      isCompleted: r.isCompleted,
      triggersDeliveryEta: r.triggersDeliveryEta,
      isArchived: r.isArchived,
      archivedAt: r.archivedAt ? r.archivedAt.toISOString() : null,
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

const toDto = (
  status: OrderStatus,
  config: OrderStatusConfig,
  usage?: OrderStatusUsage,
): OrderStatusDto => ({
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
  isInitial: status.isInitial,
  isCompleted: status.isCompleted,
  triggersDeliveryEta: status.triggersDeliveryEta,
  isArchived: status.isArchived,
  archivedAt: status.archivedAt ? status.archivedAt.toISOString() : null,
  transitions: config.transitions.get(status.name) ?? [],
  ...(usage ? { usage } : {}),
});

const getUsageMap = async (): Promise<Map<string, OrderStatusUsage>> => {
  const [orderRows, historyRows] = await Promise.all([
    Order.findAll({
      attributes: ['currentStatus', [fn('COUNT', col('id')), 'count']],
      group: ['currentStatus'],
      raw: true,
    }) as unknown as Promise<
      Array<{ currentStatus: string; count: string | number | null }>
    >,
    StatusHistory.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    }) as unknown as Promise<
      Array<{ status: string; count: string | number | null }>
    >,
  ]);

  const map = new Map<string, OrderStatusUsage>();
  const ensure = (name: string): OrderStatusUsage => {
    const current = map.get(name) ?? { orders: 0, histories: 0 };
    map.set(name, current);
    return current;
  };
  for (const row of orderRows) {
    if (row.currentStatus) ensure(row.currentStatus).orders = Number(row.count ?? 0);
  }
  for (const row of historyRows) {
    if (row.status) ensure(row.status).histories = Number(row.count ?? 0);
  }
  return map;
};

export const listOrderStatuses = async (): Promise<OrderStatusDto[]> => {
  const config = await getOrderStatusConfig();
  const [rows, usage] = await Promise.all([
    OrderStatus.findAll({
      order: [
        ['sortOrder', 'ASC'],
        ['name', 'ASC'],
      ],
    }),
    getUsageMap(),
  ]);
  return rows.map((row) => toDto(row, config, usage.get(row.name)));
};

export const getOrderStatusById = async (id: string): Promise<OrderStatusDto> => {
  const status = await OrderStatus.findByPk(id);
  if (!status) throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);
  const [config, usage] = await Promise.all([
    getOrderStatusConfig(),
    Promise.all([
      Order.count({ where: { currentStatus: status.name } }),
      StatusHistory.count({ where: { status: status.name } }),
    ]),
  ]);
  return toDto(status, config, {
    orders: usage[0],
    histories: usage[1],
  });
};

const assertNameAvailable = async (
  name: string,
  excludeId: string | undefined,
  transaction: Transaction,
): Promise<void> => {
  const existing = await OrderStatus.findOne({ where: { name }, transaction });
  if (existing && existing.id !== excludeId) {
    throw new ApiError(
      'ORDER_STATUS_NAME_TAKEN',
      `Ya existe un estado de pedido llamado '${name}'.`,
      409,
    );
  }
};

/**
 * Valida que `transitions` referencie estados existentes y no archivados, y
 * que no incluya al propio estado. Devuelve los ids.
 */
const resolveTransitionIds = async (
  fromId: string,
  transitions: string[],
  transaction: Transaction,
  ignoreName?: string,
): Promise<string[]> => {
  const unique = [...new Set(transitions)].filter((name) => name !== ignoreName);
  if (unique.length === 0) return [];
  const targets = await OrderStatus.findAll({
    where: { name: { [Op.in]: unique }, isArchived: false },
    transaction,
  });
  const found = new Map(targets.map((t) => [t.name, t.id]));
  const missing = unique.filter((t) => !found.has(t));
  if (missing.length) {
    throw new ApiError(
      'ORDER_STATUS_NOT_FOUND',
      `Estados de destino inexistentes o archivados: ${missing.join(', ')}.`,
      404,
    );
  }
  return unique.map((t) => found.get(t)!).filter((id) => id !== fromId);
};

const replaceTransitions = async (
  fromId: string,
  toIds: string[],
  transaction: Transaction,
): Promise<void> => {
  await OrderStatusTransition.destroy({
    where: { fromStatusId: fromId },
    transaction,
  });
  if (toIds.length) {
    await OrderStatusTransition.bulkCreate(
      toIds.map((toStatusId) => ({ fromStatusId: fromId, toStatusId })),
      { transaction },
    );
  }
};

interface ResolvedFlags {
  isTerminal: boolean;
  isCancellation: boolean;
  countsAsSale: boolean;
  clientCancellable: boolean;
  isActive: boolean;
  isInitial: boolean;
  isCompleted: boolean;
  triggersDeliveryEta: boolean;
}

/**
 * Resuelve los flags efectivos a partir del payload y del estado actual.
 * Las combinaciones derivadas (cancelación => terminal y no-venta) se
 * normalizan acá; las contradictorias se rechazan en assertRoleCompatibility.
 */
const resolveFlags = (
  input: UpdateOrderStatusInput,
  current?: OrderStatus,
): ResolvedFlags => {
  const isCancellation = input.isCancellation ?? current?.isCancellation ?? false;
  let isTerminal = input.isTerminal ?? current?.isTerminal ?? false;
  let countsAsSale = input.countsAsSale ?? current?.countsAsSale ?? true;
  let clientCancellable = input.clientCancellable ?? current?.clientCancellable ?? false;
  let isCompleted = input.isCompleted ?? current?.isCompleted ?? false;

  if (isCancellation) {
    isTerminal = true;
    countsAsSale = false;
    clientCancellable = false;
  }
  if (isCompleted) {
    isTerminal = true;
    countsAsSale = true;
    clientCancellable = false;
  }
  if (isTerminal) clientCancellable = false;

  return {
    isTerminal,
    isCancellation,
    countsAsSale,
    clientCancellable,
    isActive: input.isActive ?? current?.isActive ?? true,
    isInitial: input.isInitial ?? current?.isInitial ?? false,
    isCompleted,
    triggersDeliveryEta:
      input.triggersDeliveryEta ?? current?.triggersDeliveryEta ?? false,
  };
};

const assertRoleCompatibility = (flags: ResolvedFlags, name: string): void => {
  const fail = (message: string): never => {
    throw new ApiError('ORDER_STATUS_INVALID_ROLE', `${name}: ${message}`, 400);
  };

  if (flags.isInitial && flags.isCancellation)
    fail('un estado inicial no puede ser de cancelación.');
  if (flags.isInitial && flags.isCompleted)
    fail('un estado inicial no puede ser el estado completado.');
  if (flags.isInitial && flags.isTerminal)
    fail('un estado inicial no puede ser terminal.');
  if (flags.isInitial && !flags.isActive)
    fail('un estado inicial debe estar activo.');
  if (flags.isCompleted && flags.isCancellation)
    fail('un estado completado no puede ser de cancelación.');
  if (flags.isCompleted && !flags.isTerminal)
    fail('un estado completado debe ser terminal.');
  if (flags.isCompleted && !flags.countsAsSale)
    fail('un estado completado debe contar como venta.');
  if (flags.triggersDeliveryEta && flags.isCancellation)
    fail('un estado de cancelación no puede disparar el ETA de entrega.');
  if (flags.triggersDeliveryEta && flags.isInitial)
    fail('el estado inicial no puede disparar el ETA de entrega.');
};

const assertAnotherInitialExists = async (
  excludeId: string,
  transaction: Transaction,
): Promise<void> => {
  const count = await OrderStatus.count({
    where: {
      isInitial: true,
      isActive: true,
      isArchived: false,
      id: { [Op.ne]: excludeId },
    },
    transaction,
  });
  if (count === 0) {
    throw new ApiError(
      'ORDER_STATUS_INITIAL_REQUIRED',
      'Debe existir un estado inicial activo. Marcá otro estado como inicial antes de quitarle el rol.',
      400,
    );
  }
};

const assertAnotherCompletedExists = async (
  excludeId: string,
  transaction: Transaction,
  onlyActive = false,
): Promise<void> => {
  const count = await OrderStatus.count({
    where: {
      isCompleted: true,
      isArchived: false,
      ...(onlyActive ? { isActive: true } : {}),
      id: { [Op.ne]: excludeId },
    },
    transaction,
  });
  if (count === 0) {
    throw new ApiError(
      'ORDER_STATUS_COMPLETED_REQUIRED',
      'Debe existir al menos un estado completado. Marcá otro estado como completado antes de quitarle el rol.',
      400,
    );
  }
};

const assertAnotherCancellationExists = async (
  excludeId: string,
  transaction: Transaction,
  onlyActive = false,
): Promise<void> => {
  const count = await OrderStatus.count({
    where: {
      isCancellation: true,
      isArchived: false,
      ...(onlyActive ? { isActive: true } : {}),
      id: { [Op.ne]: excludeId },
    },
    transaction,
  });
  if (count === 0) {
    throw new ApiError(
      'ORDER_STATUS_CANCELLATION_REQUIRED',
      'Debe existir al menos un estado de cancelación activo. Marcá otro estado como cancelación antes de quitarle el rol.',
      400,
    );
  }
};

/** Guarda común para desactivar o archivar un estado. */
const assertCanStopOffering = async (
  status: OrderStatus,
  transaction: Transaction,
): Promise<void> => {
  if (status.isInitial) {
    throw new ApiError(
      'ORDER_STATUS_INITIAL_PROTECTED',
      `'${status.name}' es el estado inicial: no se puede desactivar ni archivar. Marcá otro estado como inicial primero.`,
      400,
    );
  }
  if (status.isCompleted) await assertAnotherCompletedExists(status.id, transaction, true);
  if (status.isCancellation) await assertAnotherCancellationExists(status.id, transaction, true);
};

export const createOrderStatus = async (
  input: CreateOrderStatusInput,
): Promise<OrderStatusDto> => {
  let createdId = '';

  await sequelize.transaction(async (transaction) => {
    await assertNameAvailable(input.name, undefined, transaction);

    const flags = resolveFlags(input);
    const shouldClearTransitions = flags.isTerminal || flags.isCancellation;
    let transitionIds: string[] | undefined;

    if (shouldClearTransitions) {
      transitionIds = [];
    } else if (input.transitions !== undefined) {
      transitionIds = await resolveTransitionIds(
        // El id todavía no existe; se ignoran las autoconexiones por nombre.
        '',
        input.transitions,
        transaction,
        input.name,
      );
      if (transitionIds.length === 0) flags.isTerminal = true;
    }

    assertRoleCompatibility(flags, input.name);

    const status = await OrderStatus.create(
      {
        name: input.name,
        color: input.color ?? null,
        sortOrder: input.sortOrder ?? 0,
        isTerminal: flags.isTerminal,
        isCancellation: flags.isCancellation,
        countsAsSale: flags.countsAsSale,
        clientCancellable: flags.clientCancellable,
        isActive: flags.isActive,
        isInitial: flags.isInitial,
        isCompleted: flags.isCompleted,
        triggersDeliveryEta: flags.triggersDeliveryEta,
        isArchived: false,
        archivedAt: null,
      },
      { transaction },
    );
    createdId = status.id;

    if (flags.isInitial) {
      await OrderStatus.update(
        { isInitial: false },
        {
          where: { isInitial: true, id: { [Op.ne]: status.id } },
          transaction,
        },
      );
    }

    if (flags.triggersDeliveryEta) {
      await OrderStatus.update(
        { triggersDeliveryEta: false },
        {
          where: { triggersDeliveryEta: true, id: { [Op.ne]: status.id } },
          transaction,
        },
      );
    }

    if (transitionIds !== undefined) {
      const toIds = transitionIds.filter((toId) => toId !== status.id);
      await replaceTransitions(status.id, toIds, transaction);
    }
  });

  invalidateOrderStatusCache();
  return getOrderStatusById(createdId);
};

export const updateOrderStatus = async (
  id: string,
  input: UpdateOrderStatusInput,
): Promise<OrderStatusDto> => {
  await sequelize.transaction(async (transaction) => {
    const status = await OrderStatus.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!status) {
      throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);
    }

    const oldName = status.name;
    const flags = resolveFlags(input, status);

    const shouldClearTransitions = flags.isTerminal || flags.isCancellation;
    let transitionIds: string[] | undefined;
    if (shouldClearTransitions) {
      transitionIds = [];
    } else if (input.transitions !== undefined) {
      transitionIds = await resolveTransitionIds(status.id, input.transitions, transaction);
      if (transitionIds.length === 0) flags.isTerminal = true;
    }

    assertRoleCompatibility(flags, input.name ?? status.name);

    if (input.name !== undefined && input.name !== oldName) {
      await assertNameAvailable(input.name, id, transaction);
      status.name = input.name;
    }

    // Rol inicial: único y siempre activo.
    if (!status.isInitial && flags.isInitial) {
      await OrderStatus.update(
        { isInitial: false },
        {
          where: { isInitial: true, id: { [Op.ne]: status.id } },
          transaction,
        },
      );
    } else if (status.isInitial && !flags.isInitial) {
      await assertAnotherInitialExists(status.id, transaction);
    }

    // El ETA de entrega se recalcula en un único punto del flujo: marcar uno
    // nuevo desmarca el anterior.
    if (!status.triggersDeliveryEta && flags.triggersDeliveryEta) {
      await OrderStatus.update(
        { triggersDeliveryEta: false },
        {
          where: { triggersDeliveryEta: true, id: { [Op.ne]: status.id } },
          transaction,
        },
      );
    }

    // No se puede quitar el último estado completado / de cancelación.
    if (status.isCompleted && !flags.isCompleted) {
      await assertAnotherCompletedExists(status.id, transaction);
    }
    if (status.isCancellation && !flags.isCancellation) {
      await assertAnotherCancellationExists(status.id, transaction);
    }

    // Desactivar desde el formulario es equivalente a dejar de ofrecerlo.
    if (status.isActive && !flags.isActive) {
      await assertCanStopOffering(status, transaction);
    }

    status.color = input.color !== undefined ? input.color : status.color;
    status.sortOrder = input.sortOrder ?? status.sortOrder;
    status.isTerminal = flags.isTerminal;
    status.isCancellation = flags.isCancellation;
    status.countsAsSale = flags.countsAsSale;
    status.clientCancellable = flags.clientCancellable;
    status.isActive = flags.isActive;
    status.isInitial = flags.isInitial;
    status.isCompleted = flags.isCompleted;
    status.triggersDeliveryEta = flags.triggersDeliveryEta;
    await status.save({ transaction });

    // Rename en cascada: los pedidos y el historial guardan el nombre, no el id.
    if (status.name !== oldName) {
      await Order.update(
        { currentStatus: status.name },
        { where: { currentStatus: oldName }, transaction },
      );
      await StatusHistory.update(
        { status: status.name },
        { where: { status: oldName }, transaction },
      );
    }

    if (transitionIds !== undefined) {
      await replaceTransitions(status.id, transitionIds, transaction);
    }
  });

  invalidateOrderStatusCache();
  return getOrderStatusById(id);
};

export const setOrderStatusActive = async (
  id: string,
  input: SetOrderStatusActiveInput,
): Promise<OrderStatusDto> => {
  await sequelize.transaction(async (transaction) => {
    const status = await OrderStatus.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!status) {
      throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);
    }
    if (status.isArchived) {
      throw new ApiError(
        'ORDER_STATUS_ARCHIVED',
        'El estado está archivado. Restauralo antes de activarlo.',
        400,
      );
    }
    if (status.isActive && !input.isActive) {
      await assertCanStopOffering(status, transaction);
    }
    status.isActive = input.isActive;
    await status.save({ transaction });
  });

  invalidateOrderStatusCache();
  return getOrderStatusById(id);
};

/**
 * Borrado lógico. El estado deja de ofrecerse en el flujo y en el catálogo
 * administrable, pero la fila se conserva para que `orders.current_status` y
 * `status_histories.status` sigan resolviendo. Se puede restaurar.
 */
export const removeOrderStatus = async (id: string): Promise<void> => {
  await sequelize.transaction(async (transaction) => {
    const status = await OrderStatus.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!status) {
      throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);
    }
    if (status.isArchived) return;

    await assertCanStopOffering(status, transaction);

    status.isArchived = true;
    status.archivedAt = new Date();
    status.isActive = false;
    await status.save({ transaction });
  });

  invalidateOrderStatusCache();
};

export const restoreOrderStatus = async (id: string): Promise<OrderStatusDto> => {
  await sequelize.transaction(async (transaction) => {
    const status = await OrderStatus.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!status) {
      throw new ApiError('NOT_FOUND', 'Estado de pedido no encontrado.', 404);
    }

    status.isArchived = false;
    status.archivedAt = null;
    status.isActive = true;

    // Defensivo: si quedó marcado como inicial y ya hay otro, se conserva el
    // rol del estado activo y el restaurado vuelve como estado normal.
    if (status.isInitial) {
      const otherInitial = await OrderStatus.count({
        where: {
          isInitial: true,
          isArchived: false,
          id: { [Op.ne]: status.id },
        },
        transaction,
      });
      if (otherInitial > 0) status.isInitial = false;
    }

    await status.save({ transaction });
  });

  invalidateOrderStatusCache();
  return getOrderStatusById(id);
};
