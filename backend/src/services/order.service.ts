import { isBranchOpenNow } from '../utils/schedule';
import { notifyAdmin, notifyUser, broadcastStockUpdate } from '../socket';
import { Branch, Coupon, BranchIngredient, BranchSchedule, BranchProduct, Ingredient, Order, OrderDetail, OrderDetailCustomization, OrderDetailIngredient, OrderPromotion, ProductIngredient, ProductOption, StatusHistory, Product, User, sequelize } from '../models';
import { branchHasFullStock, getGlobalMaxStockMap } from './branchStock.service';
import { CreateOrderInput, EstimatePreviewInput, ListOrdersQuery, cancellationReasonSchema } from '../schemas/order.schema';
import { getOrderStatusConfig, OrderStatusConfig } from './orderStatus.service';
import { ZodError, ZodIssueCode, z } from 'zod';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { geocodeAddress } from '../utils/geocode';
import { findNearestBranch, haversine } from '../utils/haversine';
import { findNearestBranchWithDuration, getOsrmConfig, getRouteDurationSeconds } from '../utils/osrm';
import { buildEstimatedDeliveryAt, haversineTripMinutes, maxPrepMinutes, secondsToMinutes } from '../utils/deliveryEstimate';
import { getSettings } from './settings.service';
import { buildProductPromotionsMap, computeOrderDiscount, getDrinkProductIds, round2 } from './promotion.service';
import { generateOrderPdf, TicketOrderData } from './ticket.service';
import { sendOrderConfirmationEmail } from './mailer.service';
import { logger } from '../utils/logger';
import { Op, QueryTypes, Transaction } from 'sequelize';

export const checkIsBirthday = (birthDate: Date | string | null | undefined, validityDays: number = 3): boolean => {
  if (!birthDate) return false;
  const bdate = new Date(birthDate);
  if (isNaN(bdate.getTime())) return false;
  const today = new Date();
  const currentYear = today.getFullYear();
  const thisYearBirthday = new Date(currentYear, bdate.getUTCMonth(), bdate.getUTCDate());
  const todayMid = new Date(currentYear, today.getMonth(), today.getDate());
  const diffMs = Math.abs(todayMid.getTime() - thisYearBirthday.getTime());
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return diffDays <= validityDays;
};

interface BranchCoords { id: string; latitude: number | null; longitude: number | null }

interface ResolvedBranch { branchId: string; tripMin: number | null }

/**
 * Valida que un estado pertenezca al catálogo configurado en BD (o al de
 * fallback). Lanza un ZodError con path ['status'] para conservar el contrato
 * histórico 400 VALIDATION_ERROR / issues[0].field === 'status' que antes
 * resolvía el z.enum en el schema.
 */
const assertStatusInCatalog = (status: string, config: OrderStatusConfig): void => {
  if (config.byName.has(status)) return;
  throw new ZodError([
    {
      code: ZodIssueCode.custom,
      path: ['status'],
      message: 'El estado especificado no es válido.',
    },
  ]);
};

// Viaje cliente -> sucursal: OSRM primero, Haversine configurable como fallback.
// Sin coordenadas o sin fallback habilitado retorna null (pickup o desconocido).
const tripToBranch = async (
  client: { latitude: number; longitude: number },
  branch: BranchCoords,
): Promise<number | null> => {
  if (branch.latitude == null || branch.longitude == null) return null;
  const { enabled, haversineFallbackEnabled, fallbackSpeedKmh } = getOsrmConfig();
  if (enabled) {
    try {
      const seconds = await getRouteDurationSeconds(
        client.latitude,
        client.longitude,
        Number(branch.latitude),
        Number(branch.longitude),
      );
      if (seconds != null) return secondsToMinutes(seconds);
      logger.warn('OSRM returned no route, falling back to Haversine');
    } catch (error) {
      logger.warn({ error }, 'OSRM routing failed, falling back to Haversine');
    }
  }
  if (!haversineFallbackEnabled) return null;
  return haversineTripMinutes(
    client.latitude,
    client.longitude,
    Number(branch.latitude),
    Number(branch.longitude),
    fallbackSpeedKmh,
  );
};

const resolveOrderBranch = async (
  branchId?: string | null,
  authUserId?: string,
  deliveryAddress?: string | null,
  items?: { productId: string; quantity: number; optionIds?: string[] }[],
): Promise<ResolvedBranch> => {
  const resolveAddress = async (addr: string | null | undefined) => {
    if (!addr || addr.trim().length < 5) return null;
    try {
      return await geocodeAddress(addr.trim());
    } catch {
      return null;
    }
  };

  const clientCoords =
    (await resolveAddress(deliveryAddress)) ??
    (authUserId && !deliveryAddress ? await resolveMainAddressCoords(authUserId) : null);

  // Helper para consultar sucursales activas y filtrar PREVIAMENTE sólo las abiertas AHORA
  const getOpenActiveBranches = async () => {
    const branches = await Branch.findAll({
      where: { isActive: true },
      attributes: ['id', 'latitude', 'longitude'],
      include: [
        {
          model: BranchSchedule,
          as: 'schedules',
          attributes: ['dayOfWeek', 'openingTime', 'closingTime'],
        },
      ],
    });
    // Pre-filtro: sólo sucursales que estén abiertas en este momento
    const openBranches = branches.filter((b) => isBranchOpenNow(b.schedules));
    return openBranches;
  };

  // 1. Si el cliente o llamador especifica sucursal explícita
  if (branchId) {
    const branch = await Branch.findByPk(branchId, {
      attributes: ['id', 'isActive', 'latitude', 'longitude'],
      include: [
        {
          model: BranchSchedule,
          as: 'schedules',
          attributes: ['dayOfWeek', 'openingTime', 'closingTime'],
        },
      ],
    });
    if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'La sucursal especificada no existe.', 400);
    if (!branch.isActive) throw new ApiError('BRANCH_INACTIVE', 'La sucursal especificada no está activa.', 400);
    if (!isBranchOpenNow(branch.schedules)) {
      throw new ApiError(
        'BRANCH_CLOSED',
        'La sucursal seleccionada se encuentra cerrada o en receso en este momento.',
        400,
      );
    }
    const typed = branch as unknown as BranchCoords;
    const tripMin = clientCoords ? await tripToBranch(clientCoords, typed) : null;
    return { branchId, tripMin };
  }

  // 2. Automático: más cercana por tiempo de viaje (OSRM) con fallback a Haversine
  const tryGeocodeNearest = async (addr: string, list: BranchCoords[]): Promise<ResolvedBranch | null> => {
    let coords: { latitude: number; longitude: number };
    try {
      coords = await geocodeAddress(addr);
    } catch {
      return null;
    }
    const { enabled, topCandidates, haversineFallbackEnabled, fallbackSpeedKmh } = getOsrmConfig();
    // Prefiltro Haversine al top-N para no pedir matrices gigantes al servidor
    // público y después refina con una sola llamada a OSRM table (1 x N).
    if (enabled && list.length > 1) {
      try {
        const ranked = [...list]
          .filter((b) => b.latitude != null && b.longitude != null)
          .sort(
            (a, b) =>
              haversine(coords.latitude, coords.longitude, Number(a.latitude), Number(a.longitude)) -
              haversine(coords.latitude, coords.longitude, Number(b.latitude), Number(b.longitude)),
          )
          .slice(0, Math.max(2, Math.min(topCandidates, list.length)));
        if (ranked.length > 1) {
          const routed = await findNearestBranchWithDuration(coords.latitude, coords.longitude, ranked);
          if (routed) {
            const tripMin =
              routed.durationSeconds != null
                ? secondsToMinutes(routed.durationSeconds)
                : haversineFallbackEnabled
                  ? haversineTripMinutes(
                      coords.latitude,
                      coords.longitude,
                      Number((routed.branch as BranchCoords).latitude),
                      Number((routed.branch as BranchCoords).longitude),
                      fallbackSpeedKmh,
                    )
                  : null;
            return { branchId: (routed.branch as unknown as { id: string }).id, tripMin };
          }
          logger.warn('OSRM returned no routable branch, falling back to Haversine');
        }
      } catch (error) {
        // si falla routing (timeout, 5xx, NoRoute), sigue a fallback Haversine
        logger.warn({ error }, 'OSRM routing failed, falling back to Haversine');
      }
    }
    const nearest = findNearestBranch(coords.latitude, coords.longitude, list);
    if (nearest) {
      const n = nearest as unknown as BranchCoords;
      const tripMin =
        n.latitude != null && n.longitude != null && haversineFallbackEnabled
          ? haversineTripMinutes(
              coords.latitude,
              coords.longitude,
              Number(n.latitude),
              Number(n.longitude),
              fallbackSpeedKmh,
            )
          : null;
      return { branchId: (nearest as unknown as { id: string }).id, tripMin };
    }
    return null;
  };

  // PRE-FILTRO TEMPORAL ESTRICTO: Sólo sucursales activas y abiertas en este instante
  const openBranches = await getOpenActiveBranches();
  if (openBranches.length === 0) {
    throw new ApiError(
      'BRANCHES_CLOSED',
      'En este momento todas nuestras sucursales se encuentran cerradas o en horario de receso. Por favor realiza tu pedido en nuestros horarios de atención.',
      400,
    );
  }
  const openList = openBranches as unknown as BranchCoords[];

  if (deliveryAddress) {
    // Si no hay items que verificar, usar el resultado directo (estimación de precio / previewEstimate)
    if (!items || items.length === 0) {
      const nearest = await tryGeocodeNearest(deliveryAddress, openList);
      if (nearest) return nearest;
    } else {
      // Algoritmo de asignación inteligente por stock (SÓLO ENTRE LAS ABIERTAS):
      const { enabled, topCandidates, haversineFallbackEnabled, fallbackSpeedKmh } = getOsrmConfig();
      let coords: { latitude: number; longitude: number } | null = null;
      try {
        coords = await geocodeAddress(deliveryAddress.trim());
      } catch {
        // sin geocoding, usar fallback
      }

      if (coords) {
        // Ordenar por distancia Haversine (prefiltro rápido) entre las abiertas
        const sorted = [...openList]
          .filter((b) => b.latitude != null && b.longitude != null)
          .sort(
            (a, b) =>
              haversine(coords!.latitude, coords!.longitude, Number(a.latitude), Number(a.longitude)) -
              haversine(coords!.latitude, coords!.longitude, Number(b.latitude), Number(b.longitude)),
          );

        // Validar radio de cobertura máximo configurado
        const nearestKm = haversine(coords!.latitude, coords!.longitude, Number(sorted[0].latitude), Number(sorted[0].longitude));
        const settings = await getSettings();
        if (nearestKm > settings.maxCoverageKm) {
          throw new ApiError(
            'OUT_OF_COVERAGE',
            `Tu dirección queda fuera de nuestra zona de cobertura (${nearestKm.toFixed(1)} km; máximo permitido: ${settings.maxCoverageKm} km).`,
            400,
          );
        }

        // Intentar OSRM para el top-N, con fallback a Haversine
        let rankedIds: string[] = sorted.map((b) => (b as unknown as { id: string }).id);
        let routedBranches: { id: string; b: BranchCoords; secs: number }[] | null = null;
        if (enabled && sorted.length > 1) {
          try {
            const top = sorted.slice(0, Math.max(2, Math.min(topCandidates, sorted.length)));
            routedBranches = await Promise.all(
              top.map(async (b) => {
                try {
                  const secs = await getRouteDurationSeconds(
                    coords!.latitude, coords!.longitude,
                    Number(b.latitude), Number(b.longitude),
                  );
                  return { id: (b as unknown as { id: string }).id, b, secs: secs ?? Infinity };
                } catch {
                  return { id: (b as unknown as { id: string }).id, b, secs: Infinity };
                }
              }),
            );
            routedBranches.sort((a, b) => a.secs - b.secs);
            rankedIds = routedBranches.map((r) => r.id);
          } catch {
            logger.warn('OSRM ranking failed in stock-aware routing, using Haversine order');
          }
        }

        // Iterar en orden de cercanía hasta encontrar una sucursal abierta con stock completo
        for (const candidateId of rankedIds) {
          const hasStock = await branchHasFullStock(candidateId, items);
          if (hasStock) {
            const branch = openList.find((b) => (b as unknown as { id: string }).id === candidateId)!;
            const routedMatch = routedBranches?.find((r) => r.id === candidateId);
            const tripMin =
              routedMatch && routedMatch.secs !== Infinity && routedMatch.secs > 0
                ? secondsToMinutes(routedMatch.secs)
                : branch.latitude != null && branch.longitude != null && haversineFallbackEnabled
                  ? haversineTripMinutes(
                      coords.latitude, coords.longitude,
                      Number(branch.latitude), Number(branch.longitude),
                      fallbackSpeedKmh,
                    )
                  : null;
            logger.info({ branchId: candidateId, tripMin }, 'Branch selected with full stock (and currently open)');
            return { branchId: candidateId, tripMin };
          }
          logger.info({ branchId: candidateId }, 'Branch skipped: insufficient stock, trying next');
        }

        // Ninguna sucursal abierta tiene stock completo: identificar el producto problemático
        const productIds = items.map((i) => i.productId);
        const maxMap = await getGlobalMaxStockMap(productIds);
        for (const item of items) {
          const maxAvailable = maxMap.get(item.productId) ?? 0;
          const productRow = await import('../models').then((m) =>
            m.Product.findByPk(item.productId, { attributes: ['name'] }),
          );
          const productName = productRow?.name ?? item.productId;
          if (maxAvailable === 0) {
            throw new ApiError(
              'PRODUCT_OUT_OF_STOCK',
              `"${productName}" está agotado en todas las sucursales. Por favor quítalo del carrito para continuar.`,
              400,
            );
          }
          if (maxAvailable < item.quantity) {
            throw new ApiError(
              'PRODUCT_INSUFFICIENT_STOCK',
              `"${productName}" solo cuenta con ${maxAvailable} unidades disponibles en tu zona. Por favor reduce la cantidad solicitada.`,
              400,
            );
          }
        }
        throw new ApiError('NO_STOCK_IN_AREA', 'No hay sucursales disponibles con stock suficiente para tu pedido.', 400);
      }
    }
  }

  // 2b. Intentar con Address principal si no se envió deliveryAddress
  if (!deliveryAddress && authUserId) {
    const mainCoords = await resolveMainAddressCoords(authUserId);
    if (mainCoords) {
      const nearest = await tryGeocodeNearest(`${mainCoords.latitude},${mainCoords.longitude}`, openList);
      if (nearest) return nearest;
    }
  }

  // 3. Fallback: sucursal del usuario (si está dentro de las abiertas)
  if (authUserId) {
    const user = (await sequelize.models.User.findByPk(authUserId, { attributes: ['branchId'] })) as unknown as { branchId: string | null } | null;
    if (user?.branchId) {
      const isOpenAndActive = openList.some((b) => b.id === user.branchId);
      if (isOpenAndActive) return { branchId: user.branchId, tripMin: null };
    }
  }

  // 4. Fallback final: primera sucursal abierta
  const fallback = openList[0];
  return { branchId: fallback.id, tripMin: null };
};

const resolveMainAddressCoords = async (authUserId: string) => {
  const addresses = await sequelize.query(
    'SELECT street, number, city FROM addresses WHERE user_id = :userId AND is_main = true LIMIT 1',
    { replacements: { userId: authUserId }, type: QueryTypes.SELECT },
  ) as { street: string; number: string; city: string }[];
  if (addresses.length === 0) return null;
  const a = addresses[0];
  try {
    return await geocodeAddress(`${a.street} ${a.number}, ${a.city}`);
  } catch {
    return null;
  }
};

const ORDER_ATTRIBUTES = ['id', 'userId', 'branchId', 'addressId', 'deliveryAddress', 'deliveryLatitude', 'deliveryLongitude', 'currentStatus', 'cancellationReason', 'observations', 'total', 'discount', 'paymentMethod', 'creationDate', 'estimatedPrepMin', 'estimatedTripMin', 'estimatedDeliveryAt', 'createdAt', 'updatedAt'];

const ORDER_DETAIL_INCLUDE = {
  model: OrderDetail,
  as: 'orderDetails',
  attributes: ['id', 'productId', 'quantity', 'unitPrice'],
  include: [
    { model: Product, as: 'product', attributes: ['id', 'name', 'price'] },
    {
      model: OrderDetailCustomization,
      as: 'customizations',
      attributes: ['id', 'optionId', 'type', 'name', 'priceDelta'],
    },
  ],
};

const ORDER_PROMOTIONS_INCLUDE = {
  model: OrderPromotion,
  as: 'appliedPromotions',
  attributes: [
    'id',
    'promotionId',
    'promotionName',
    'promotionType',
    'discountPercent',
    'discountAmount',
    'source',
    'units',
  ],
};

const STATUS_INCLUDE = {
  model: StatusHistory,
  as: 'statusHistories',
  attributes: ['id', 'status', 'dateTime'],
  order: [['dateTime', 'ASC']] as [string, string][],
};

const USER_INCLUDE = {
  model: User,
  as: 'user',
  attributes: ['id', 'first_name', 'last_name', 'email'],
};

const BRANCH_INCLUDE = {
  model: Branch,
  as: 'branch',
  attributes: ['id', 'name', 'street', 'number', 'city', 'postalCode', 'phone', 'latitude', 'longitude'],
};

type ResolvedCustomization = {
  optionId: string;
  type: string;
  name: string;
  priceDelta: number;
};

const formatDateDMY = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
};

type ResolvedItem = {
  item: CreateOrderInput['items'][number];
  unitPrice: number;
  customizations: ResolvedCustomization[];
};

/**
 * Valida las personalizaciones pedidas por el cliente contra las opciones que
 * el producto tiene hoy en la BD (nunca contra lo que envía el frontend) y
 * calcula el precio unitario final.
 *
 * Reglas:
 * - cada opción tiene que existir, pertenecer al producto y estar disponible;
 * - a lo sumo un tamaño y a lo sumo un sabor;
 * - si el producto ofrece tamaños/sabores disponibles, elegir uno es
 *   obligatorio (si sólo tiene uno, el frontend lo preselecciona);
 * - el precio final es precio base + suma de priceDelta de las opciones
 *   elegidas. Los `remove` siempre aportan 0: quitar ingrediente no descuenta.
 */
const resolveItemCustomizations = (
  item: CreateOrderInput['items'][number],
  product: Product,
  productOptions: ProductOption[],
): ResolvedItem => {
  const requestedIds = [...new Set(item.optionIds ?? [])];
  const optionsById = new Map(productOptions.map((option) => [option.id, option]));

  const selected: ProductOption[] = [];
  for (const optionId of requestedIds) {
    const option = optionsById.get(optionId);
    if (!option) {
      throw new ApiError(
        'CUSTOMIZATION_OPTION_NOT_FOUND',
        `La opción ${optionId} no pertenece al producto "${product.name}".`,
        400,
      );
    }
    if (!option.isAvailable) {
      throw new ApiError(
        'CUSTOMIZATION_OPTION_UNAVAILABLE',
        `La opción "${option.name}" no está disponible.`,
        400,
      );
    }
    selected.push(option);
  }

  const sizes = selected.filter((option) => option.type === 'size');
  const flavors = selected.filter((option) => option.type === 'flavor');
  if (sizes.length > 1) {
    throw new ApiError('INVALID_CUSTOMIZATION', 'Sólo podés elegir un tamaño.', 400);
  }
  if (flavors.length > 1) {
    throw new ApiError('INVALID_CUSTOMIZATION', 'Sólo podés elegir un sabor.', 400);
  }
  const offersSize = productOptions.some((o) => o.type === 'size' && o.isAvailable);
  const offersFlavor = productOptions.some((o) => o.type === 'flavor' && o.isAvailable);
  if (offersSize && sizes.length === 0) {
    throw new ApiError('INVALID_CUSTOMIZATION', `Elegí un tamaño para "${product.name}".`, 400);
  }
  if (offersFlavor && flavors.length === 0) {
    throw new ApiError('INVALID_CUSTOMIZATION', `Elegí un sabor para "${product.name}".`, 400);
  }

  const priceDelta = selected.reduce((sum, option) => sum + Number(option.priceDelta), 0);
  return {
    item,
    unitPrice: Number(product.price) + priceDelta,
    customizations: selected.map((option) => ({
      optionId: option.id,
      type: option.type,
      name: option.name,
      priceDelta: Number(option.priceDelta),
    })),
  };
};

export const createOrder = async (input: CreateOrderInput, authUserId?: string) => {
  // El schema HTTP ya exige items.min(1), pero createOrder es el punto donde se
  // persiste el pedido: sin esta guarda una llamada directa al servicio podría
  // crear una orden sin ninguna línea (y sin productos asociados).
  if (!input.items || input.items.length === 0) {
    throw new ApiError(
      'ORDER_ITEMS_REQUIRED',
      'El pedido debe tener al menos un producto.',
      400,
    );
  }
  const lowStockAlerts: { productName: string; remainingStock: number; minStockAlert: number }[] = [];
  const statusConfig = await getOrderStatusConfig();
  const initialStatus = statusConfig.initial?.name;
  if (!initialStatus) {
    throw new ApiError(
      'ORDER_STATUS_NOT_CONFIGURED',
      'No hay un estado inicial configurado para los pedidos.',
      500,
    );
  }
  const confirmedStatus = statusConfig.confirmed?.name ?? null;

  const order = await sequelize.transaction(async (t) => {
    const productIds = input.items.map((i) => i.productId);
    // lock UPDATE (SELECT ... FOR UPDATE) sobre los productos: evita que dos pedidos
    // concurrentes lean el mismo stock y ambos validen cantidad suficiente.
    // ── Paso previo: resolver la sucursal ANTES de lockear branch_products.
    // resolveOrderBranch valida stock por sucursal al elegir la más cercana.
    // La usamos aquí sólo para obtener el branchId; el lock real va después.
    const resolved = await resolveOrderBranch(
      input.branchId ?? null,
      authUserId,
      (input as unknown as { deliveryAddress?: string | null }).deliveryAddress ?? null,
      input.items,
    );

    // Si el cliente vio una sucursal prevista en el preview (expectedBranchId) y la sucursal
    // elegida ahora es diferente (por ejemplo, porque la anterior cerró en el intermedio y otra
    // sucursal puede tomar el pedido), se rechaza con error tipificado para que el cliente lo confirme explícitamente en un modal.
    if (input.expectedBranchId && resolved.branchId !== input.expectedBranchId) {
      const newBranch = await Branch.findByPk(resolved.branchId, { attributes: ['id', 'name'] });
      const newBranchName = newBranch?.name ?? 'otra sucursal';
      throw new ApiError(
        'BRANCH_REASSIGNED',
        `La sucursal prevista originalmente cerró o no puede tomar el pedido. Este pedido será tomado por ${newBranchName}.`,
        409,
        {
          newBranchId: resolved.branchId,
          newBranchName,
        },
      );
    }

    // ── Leer productos para precios, tiempos de prep y disponibilidad global ──
    const products = await Product.findAll({
      where: { id: productIds },
      attributes: ['id', 'name', 'price', 'stock', 'isAvailable', 'prepTimeMinutes'],
      transaction: t,
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of input.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new ApiError('PRODUCT_NOT_FOUND', `Producto ${item.productId} no encontrado.`, 404);
      }
      if (!product.isAvailable) {
        throw new ApiError('PRODUCT_UNAVAILABLE', `Producto ${product.id} no disponible.`, 400);
      }
    }

    // ── Recetas: ingredientes que consume cada producto ──────────────────
    const recipeRows = await ProductIngredient.findAll({
      where: { productId: productIds },
      attributes: ['productId', 'ingredientId', 'quantity'],
      include: [
        {
          model: Ingredient,
          as: 'ingredient',
          attributes: ['id', 'name', 'unit', 'isActive'],
          required: true,
        },
      ],
      transaction: t,
    });
    const recipeByProduct = new Map<
      string,
      {
        ingredientId: string;
        ingredientName: string;
        unit: string;
        quantity: number;
        isActive: boolean;
      }[]
    >();
    for (const row of recipeRows) {
      const ingredient = (
        row as unknown as {
          ingredient?: { id: string; name: string; unit: string; isActive: boolean };
        }
      ).ingredient;
      if (!ingredient) continue;
      const list = recipeByProduct.get(row.productId) ?? [];
      list.push({
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        unit: ingredient.unit,
        quantity: row.quantity,
        isActive: ingredient.isActive,
      });
      recipeByProduct.set(row.productId, list);
    }

    const itemQuantityMap = new Map<string, number>();
    for (const item of input.items) {
      itemQuantityMap.set(
        item.productId,
        (itemQuantityMap.get(item.productId) ?? 0) + item.quantity,
      );
    }

    // Los productos sin receta (datos legacy) siguen usando branch_products.
    // En producción la migración garantiza que todos tengan receta.
    const legacyItems = input.items.filter((item) => {
      const recipe = recipeByProduct.get(item.productId);
      return !recipe || recipe.length === 0;
    });
    const branchProducts = await BranchProduct.findAll({
      where: { branchId: resolved.branchId, productId: { [Op.in]: [...new Set(productIds)] } },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    const bpMap = new Map(branchProducts.map((bp) => [bp.productId, bp]));
    const lockedBpList: BranchProduct[] = [];

    // Los productos con receta también tienen que estar ofrecidos en la
    // sucursal (fila en branch_products con is_available = true).
    for (const item of input.items) {
      const recipe = recipeByProduct.get(item.productId);
      if (!recipe || recipe.length === 0) continue;
      const bp = bpMap.get(item.productId);
      const product = productMap.get(item.productId)!;
      if (!bp || !bp.isAvailable) {
        throw new ApiError(
          'PRODUCT_UNAVAILABLE_IN_BRANCH',
          `"${product.name}" no está disponible en la sucursal asignada.`,
          400,
        );
      }
    }

    for (const item of legacyItems) {
      const product = productMap.get(item.productId)!;
      let bp = bpMap.get(item.productId);

      // Compatibilidad con datos viejos: si el producto no tiene fila en
      // branch_products, se inicializa con su stock legacy.
      if (!bp) {
        const [createdBp] = await BranchProduct.findOrCreate({
          where: { branchId: resolved.branchId, productId: item.productId },
          defaults: {
            branchId: resolved.branchId,
            productId: item.productId,
            stock: product.stock ?? 0,
            minStockAlert: 5,
            isAvailable: product.isAvailable,
          },
          lock: t.LOCK.UPDATE,
          transaction: t,
        });
        bp = createdBp;
        bpMap.set(item.productId, bp);
      }

      if (!bp.isAvailable) {
        throw new ApiError(
          'PRODUCT_UNAVAILABLE_IN_BRANCH',
          `"${product.name}" no está disponible en la sucursal asignada.`,
          400,
        );
      }
      const totalRequired = itemQuantityMap.get(item.productId) ?? item.quantity;
      if (bp.stock < totalRequired) {
        throw new ApiError(
          'PRODUCT_OUT_OF_STOCK',
          `No hay stock suficiente para "${product.name}" en la sucursal seleccionada (disponibles: ${bp.stock}).`,
          400,
        );
      }
      lockedBpList.push(bp);
    }

    // Personalizaciones: se leen las opciones del producto dentro de la
    // transacción (antes de tocar stock) para validar pertenencia,
    // disponibilidad y reglas de selección, y para calcular el precio aquí.
    const productOptions = await ProductOption.findAll({
      where: { productId: productIds },
      transaction: t,
    });
    const optionsByProduct = new Map<string, ProductOption[]>();
    for (const option of productOptions) {
      const list = optionsByProduct.get(option.productId) ?? [];
      list.push(option);
      optionsByProduct.set(option.productId, list);
    }
    const resolvedItems = input.items.map((item) => {
      const product = productMap.get(item.productId)!;
      return resolveItemCustomizations(item, product, optionsByProduct.get(item.productId) ?? []);
    });

    // ── Consumo de ingredientes (receta + extras/removes) ────────────────
    const optionsById = new Map(productOptions.map((option) => [option.id, option]));

    // Un extra puede apuntar a un ingrediente que no forma parte de la receta
    // (por ejemplo "agregar bacon" en una hamburguesa sin bacon). Esos
    // ingredientes también consumen stock, así que se cargan aparte para
    // conocer nombre/unidad y validar que sigan activos.
    const optionIngredientIds = [
      ...new Set(
        resolvedItems
          .flatMap((resolved) => resolved.customizations)
          .map((customization) =>
            customization.optionId ? optionsById.get(customization.optionId) : undefined,
          )
          .filter(
            (option): option is ProductOption =>
              Boolean(option?.ingredientId) && (option?.quantityDelta ?? 0) !== 0,
          )
          .map((option) => option.ingredientId as string),
      ),
    ];
    const optionIngredients =
      optionIngredientIds.length > 0
        ? await Ingredient.findAll({
            where: { id: { [Op.in]: optionIngredientIds } },
            attributes: ['id', 'name', 'unit', 'isActive'],
            transaction: t,
          })
        : [];
    const optionIngredientMap = new Map(
      optionIngredients.map((ingredient) => [ingredient.id, ingredient]),
    );

    const itemIngredientConsumption = resolvedItems.map((resolved, index) => {
      const item = input.items[index];
      const recipe = recipeByProduct.get(item.productId) ?? [];

      // Un ingrediente desactivado globalmente no se puede consumir aunque la
      // sucursal todavía tenga la fila habilitada: la disponibilidad derivada
      // ya lo deja en 0, esto cubre pedidos con sucursal explícita.
      const inactive = recipe.find((entry) => !entry.isActive);
      if (inactive) {
        const product = productMap.get(item.productId);
        throw new ApiError(
          'INGREDIENT_INACTIVE',
          `"${product?.name ?? 'El producto'}" usa el ingrediente "${inactive.ingredientName}", que está inactivo.`,
          400,
          {
            ingredientId: inactive.ingredientId,
            ingredientName: inactive.ingredientName,
          },
        );
      }

      const deltaByIngredient = new Map<string, number>();
      for (const customization of resolved.customizations) {
        const option = customization.optionId
          ? optionsById.get(customization.optionId)
          : undefined;
        if (!option?.ingredientId) continue;
        deltaByIngredient.set(
          option.ingredientId,
          (deltaByIngredient.get(option.ingredientId) ?? 0) + (option.quantityDelta ?? 0),
        );
      }

      // Los ingredientes que tocan las opciones tienen que existir y estar
      // activos: si no, el extra se estaría sirviendo "gratis" en stock.
      for (const ingredientId of deltaByIngredient.keys()) {
        const ingredient = optionIngredientMap.get(ingredientId);
        if (!ingredient) {
          throw new ApiError(
            'INGREDIENT_NOT_FOUND',
            'Una de las personalizaciones apunta a un ingrediente inexistente.',
            400,
          );
        }
        if (!ingredient.isActive) {
          throw new ApiError(
            'INGREDIENT_INACTIVE',
            `El ingrediente "${ingredient.name}" está inactivo y no puede agregarse como extra.`,
            400,
          );
        }
      }

      const consumption = new Map<
        string,
        { ingredientId: string; ingredientName: string; unit: string; quantity: number }
      >();

      // Receta base con los deltas de las opciones aplicados.
      for (const entry of recipe) {
        const quantity =
          Math.max(0, entry.quantity + (deltaByIngredient.get(entry.ingredientId) ?? 0)) *
          item.quantity;
        if (quantity <= 0) continue;
        consumption.set(entry.ingredientId, {
          ingredientId: entry.ingredientId,
          ingredientName: entry.ingredientName,
          unit: entry.unit,
          quantity,
        });
      }

      // Extras que agregan ingredientes fuera de la receta.
      for (const [ingredientId, delta] of deltaByIngredient) {
        if (delta <= 0) continue;
        if (recipe.some((entry) => entry.ingredientId === ingredientId)) continue;
        const ingredient = optionIngredientMap.get(ingredientId)!;
        consumption.set(ingredientId, {
          ingredientId,
          ingredientName: ingredient.name,
          unit: ingredient.unit,
          quantity: delta * item.quantity,
        });
      }

      return [...consumption.values()];
    });

    const ingredientConsumption = new Map<
      string,
      { ingredientName: string; unit: string; quantity: number }
    >();
    for (const entries of itemIngredientConsumption) {
      for (const entry of entries) {
        const current = ingredientConsumption.get(entry.ingredientId);
        if (current) {
          current.quantity += entry.quantity;
        } else {
          ingredientConsumption.set(entry.ingredientId, {
            ingredientName: entry.ingredientName,
            unit: entry.unit,
            quantity: entry.quantity,
          });
        }
      }
    }

    // Lock ordenado por ingredient_id: dos pedidos concurrentes que comparten
    // ingredientes no se bloquean en distinto orden (evita deadlocks).
    const ingredientIds = [...ingredientConsumption.keys()].sort();
    const lockedIngredients =
      ingredientIds.length > 0
        ? await BranchIngredient.findAll({
            where: {
              branchId: resolved.branchId,
              ingredientId: { [Op.in]: ingredientIds },
            },
            lock: t.LOCK.UPDATE,
            transaction: t,
            order: [['ingredientId', 'ASC']],
          })
        : [];
    const ingredientMap = new Map(
      lockedIngredients.map((row) => [row.ingredientId, row]),
    );

    for (const [ingredientId, needed] of ingredientConsumption.entries()) {
      const row = ingredientMap.get(ingredientId);
      const available = row?.stock ?? 0;
      if (!row || !row.isAvailable || available < needed.quantity) {
        throw new ApiError(
          'INGREDIENT_OUT_OF_STOCK',
          `No hay stock suficiente de "${needed.ingredientName}" en la sucursal seleccionada (necesarios: ${needed.quantity}, disponibles: ${available}).`,
          400,
          {
            ingredientId,
            ingredientName: needed.ingredientName,
            required: needed.quantity,
            available,
          },
        );
      }
    }

        const settings = await getSettings();
    if (settings.storePaused) {
      throw new ApiError('STORE_PAUSED', settings.storePausedMessage, 400);
    }
    const totalItemQty = input.items.reduce((sum, item) => sum + item.quantity, 0);
    if (totalItemQty > settings.maxItemsPerOrder) {
      throw new ApiError(
        'MAX_ITEMS_EXCEEDED',
        `El pedido supera el máximo permitido de ${settings.maxItemsPerOrder} unidades (seleccionaste ${totalItemQty}).`,
        400,
      );
    }

    // Reserva de stock de ingredientes: las filas están lockeadas por el
    // findAll anterior; el decremento es atómico y seguro ante pedidos
    // concurrentes de la misma sucursal.
    for (const [ingredientId, needed] of ingredientConsumption.entries()) {
      const row = ingredientMap.get(ingredientId)!;
      await row.decrement('stock', { by: needed.quantity, transaction: t });
      if (row.stock < 0) {
        await row.update({ stock: 0 }, { transaction: t });
      }
      const remainingStock = Math.max(0, row.stock);
      if (remainingStock <= row.minStockAlert) {
        if (!lowStockAlerts.some((alert) => alert.productName === needed.ingredientName)) {
          lowStockAlerts.push({
            productName: needed.ingredientName,
            remainingStock,
            minStockAlert: row.minStockAlert,
          });
        }
      }
    }

    // Productos sin receta (compatibilidad con datos viejos): descuento legacy.
    for (const item of legacyItems) {
      const bp = bpMap.get(item.productId)!;
      await bp.decrement('stock', { by: item.quantity, transaction: t });
      if (bp.stock < 0) {
        await bp.update({ stock: 0 }, { transaction: t });
      }
      const product = productMap.get(item.productId)!;
      await product.decrement('stock', { by: item.quantity, transaction: t });
      if (product.stock < 0) {
        await product.update({ stock: 0 }, { transaction: t });
      }
      const remainingStock = Math.max(0, bp.stock);
      if (remainingStock <= bp.minStockAlert) {
        if (!lowStockAlerts.some((a) => a.productName === product.name)) {
          lowStockAlerts.push({
            productName: product.name,
            remainingStock,
            minStockAlert: bp.minStockAlert,
          });
        }
      }
    }

    const total = resolvedItems.reduce((sum, resolved) => {
      return sum + resolved.unitPrice * resolved.item.quantity;
    }, 0);

    const [drinkIds, promotionsMap] = await Promise.all([
      getDrinkProductIds(),
      buildProductPromotionsMap(new Date()),
    ]);
    const productPrices = new Map(
      input.items.map((item) => [item.productId, Number(productMap.get(item.productId)!.price)]),
    );
    if (total < settings.minOrderAmount) {
      throw new ApiError(
        'MIN_ORDER_AMOUNT_NOT_MET',
        `El monto mínimo de compra es de $${settings.minOrderAmount.toLocaleString('es-AR')}. Tu subtotal actual es de $${total.toLocaleString('es-AR')}.`,
        400,
      );
    }
    if (total > settings.maxOrderAmount) {
      throw new ApiError(
        'MAX_ORDER_AMOUNT_EXCEEDED',
        `El pedido supera el monto máximo permitido de $${settings.maxOrderAmount.toLocaleString('es-AR')}.`,
        400,
      );
    }

    // Cálculo de descuentos con estrategia configurable (Mayor Beneficio o Acumulable)
    const discountResult = computeOrderDiscount(
      input.items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
      productPrices,
      promotionsMap,
      drinkIds,
      settings.promotionStrategy,
    );
    let discount = discountResult.total;
    const appliedPromotions = discountResult.appliedPromotions;

    // Beneficio de Cumpleaños
    if (settings.birthdayDiscountEnabled && authUserId) {
      const user = await User.findByPk(authUserId, { attributes: ['id', 'birth_date'], transaction: t });
      const birthDateVal = (user as unknown as { birth_date?: Date | string | null })?.birth_date;
      if (birthDateVal && checkIsBirthday(birthDateVal, settings.birthdayValidityDays)) {
        const currentYear = new Date().getFullYear();
        const startOfYear = new Date(currentYear, 0, 1);
        const usedCount = await OrderPromotion.count({
          where: {
            promotionType: 'birthday',
            createdAt: { [Op.gte]: startOfYear },
          },
          include: [{
            model: Order,
            as: 'order',
            where: {
              userId: authUserId,
              currentStatus: { [Op.notIn]: statusConfig.nonSale },
            },
          }],
          transaction: t,
        });

        if (usedCount === 0) {
          const birthdayAmount = settings.birthdayDiscountType === 'percentage'
            ? round2((total * settings.birthdayDiscountValue) / 100)
            : Math.min(total, settings.birthdayDiscountValue);

          if (birthdayAmount > 0) {
            appliedPromotions.push({
              promotionId: null,
              name: `Beneficio de Cumpleaños (${settings.birthdayDiscountType === 'percentage' ? `${settings.birthdayDiscountValue}% OFF` : `$${settings.birthdayDiscountValue}`})`,
              type: 'birthday',
              discountPercent: settings.birthdayDiscountType === 'percentage' ? settings.birthdayDiscountValue : null,
              amount: birthdayAmount,
              units: 1,
              source: 'birthday',
            });
            discount = round2(discount + birthdayAmount);
          }
        }
      }
    }

    // Descuento por Cupón de Descuento
    if (input.couponCode) {
      const codeClean = input.couponCode.trim().toUpperCase();
      const coupon = await Coupon.findOne({
        where: { code: codeClean },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!coupon) {
        throw new ApiError('COUPON_NOT_FOUND', 'El código de descuento ingresado no existe.', 400);
      }
      if (!coupon.isActive) {
        throw new ApiError('COUPON_INACTIVE', 'Este cupón se encuentra inactivo.', 400);
      }
      const todayStr = new Date().toISOString().split('T')[0];
      if (coupon.startDate && todayStr < coupon.startDate) {
        throw new ApiError('COUPON_NOT_STARTED', `Este cupón recién estará vigente desde el ${formatDateDMY(coupon.startDate)}.`, 400);
      }
      if (coupon.endDate && todayStr > coupon.endDate) {
        throw new ApiError('COUPON_EXPIRED', `Este cupón expiró el ${formatDateDMY(coupon.endDate)}.`, 400);
      }
      if (coupon.maxUsesGlobal != null && coupon.currentUses >= coupon.maxUsesGlobal) {
        throw new ApiError('COUPON_GLOBAL_LIMIT_EXCEEDED', 'Este cupón ha agotado su cupo máximo de usos disponibles.', 400);
      }
      if (coupon.minOrderAmount > 0 && total < coupon.minOrderAmount) {
        throw new ApiError(
          'COUPON_MIN_AMOUNT_NOT_MET',
          `Este cupón requiere una compra mínima de $${Number(coupon.minOrderAmount).toLocaleString('es-AR')} (tu subtotal actual es $${Number(total).toLocaleString('es-AR')}).`,
          400,
        );
      }
      if (authUserId) {
        const userUsageCount = await OrderPromotion.count({
          where: {
            couponId: coupon.id,
            promotionType: 'coupon',
          },
          include: [
            {
              model: Order,
              as: 'order',
              where: {
                userId: authUserId,
                currentStatus: { [Op.notIn]: statusConfig.nonSale },
              },
            },
          ],
          transaction: t,
        });

        if (userUsageCount >= coupon.maxUsesPerUser) {
          throw new ApiError(
            'COUPON_USER_LIMIT_EXCEEDED',
            `Ya has utilizado este cupón en un pedido anterior (límite: ${coupon.maxUsesPerUser} uso por persona).`,
            400,
          );
        }
      }

      const couponAmount = coupon.discountType === 'percentage'
        ? round2((total * coupon.discountValue) / 100)
        : Math.min(total, Number(coupon.discountValue));

      if (couponAmount > 0) {
        appliedPromotions.push({
          promotionId: null,
          couponId: coupon.id,
          name: `Cupón (${coupon.code})`,
          type: 'coupon',
          discountPercent: coupon.discountType === 'percentage' ? coupon.discountValue : null,
          amount: couponAmount,
          units: 1,
          source: 'coupon',
        });
        discount = round2(discount + couponAmount);
        await coupon.increment('currentUses', { by: 1, transaction: t });
      }
    }


    // Tope máximo de descuento general según configuración
    const maxDiscountAllowed = round2((total * settings.maxOrderDiscountPercent) / 100);
    if (discount > maxDiscountAllowed) {
      discount = maxDiscountAllowed;
    }

    // resolved ya fue calculado antes del lock de branch_products (ver arriba)

    const rawDelivery = (input as unknown as { deliveryAddress?: string | null }).deliveryAddress?.trim() ?? null;
    let snapshotAddress: string | null = rawDelivery && rawDelivery.length >= 5 ? rawDelivery : null;
    let snapshotLat: number | null = input.latitude ?? null;
    let snapshotLng: number | null = input.longitude ?? null;
    // Si se eligió una dirección guardada, heredar sus coordenadas cuando no se envían explícitas
    if (input.addressId && (snapshotLat == null || snapshotLng == null)) {
      const saved = (await sequelize.query(
        'SELECT latitude, longitude FROM addresses WHERE id = :id LIMIT 1',
        { replacements: { id: input.addressId }, type: QueryTypes.SELECT, transaction: t }
      )) as { latitude: number | null; longitude: number | null }[];
      if (saved.length > 0) {
        if (snapshotLat == null && saved[0].latitude != null) snapshotLat = Number(saved[0].latitude);
        if (snapshotLng == null && saved[0].longitude != null) snapshotLng = Number(saved[0].longitude);
      }
    }
    if (!snapshotAddress && authUserId) {
      const addresses = await sequelize.query(
        'SELECT street, number, city, postal_code, latitude, longitude FROM addresses WHERE user_id = :userId AND is_main = true LIMIT 1',
        { replacements: { userId: authUserId }, type: QueryTypes.SELECT, transaction: t }
      ) as { street: string; number: string; city: string; postal_code: string; latitude: number | null; longitude: number | null }[];
      if (addresses.length > 0) {
        const a = addresses[0];
        snapshotAddress = `${a.street} ${a.number}, ${a.city} ${a.postal_code}`;
        if (snapshotLat == null && a.latitude != null) snapshotLat = Number(a.latitude);
        if (snapshotLng == null && a.longitude != null) snapshotLng = Number(a.longitude);
      }
    }

    // Estimación de entrega: cocina en paralelo (max prep) + viaje OSRM.
    // Sin dirección de entrega (retiro) el viaje es null y el total es solo prep.
    const prepTimes = input.items.map((item) => {
      const p = productMap.get(item.productId)! as unknown as { prepTimeMinutes?: number | null };
      return p.prepTimeMinutes ?? settings.basePrepTimeMinutes;
    });
    const estimatedPrepMin = Math.max(settings.basePrepTimeMinutes, maxPrepMinutes(prepTimes));
    const estimatedTripMin = snapshotAddress ? resolved.tripMin : null;
    const creationBase = new Date();
    const estimatedDeliveryAt = buildEstimatedDeliveryAt(creationBase, estimatedPrepMin, estimatedTripMin);

    const isFreeDelivery = Boolean(settings.freeDeliveryThreshold && total >= settings.freeDeliveryThreshold);
    const deliveryCost = isFreeDelivery ? 0 : (settings.deliveryBaseCost ?? 0);
    const finalOrderTotal = Math.max(0, Number((total - discount + deliveryCost).toFixed(2)));

    const order = await Order.create(
      {
        userId: authUserId ?? input.userId ?? null,
        branchId: resolved.branchId,
        addressId: input.addressId ?? null,
        deliveryAddress: snapshotAddress,
        deliveryLatitude: snapshotLat,
        deliveryLongitude: snapshotLng,
        currentStatus: initialStatus,
        observations: input.observations?.trim() || null,
        total: finalOrderTotal,
        discount: Number(discount.toFixed(2)),
        paymentMethod: input.paymentMethod ?? null,
        creationDate: creationBase,
        estimatedPrepMin,
        estimatedTripMin,
        estimatedDeliveryAt,
      },
      { transaction: t },
    );

    if (appliedPromotions.length > 0) {
      await OrderPromotion.bulkCreate(
        appliedPromotions.map((promotion) => ({
          orderId: order.id,
          promotionId: promotion.promotionId,
          couponId: promotion.source === 'coupon' ? promotion.couponId : null,
          promotionName: promotion.name,
          promotionType: promotion.type,
          discountPercent: promotion.discountPercent,
          discountAmount: promotion.amount,
          source: promotion.source,
          units: promotion.units,
        })),
        { transaction: t },
      );
    }

    // unitPrice guarda el precio final unitario (base + personalizaciones):
    // el subtotal del ticket sigue siendo Σ unitPrice * quantity.
    // El descuento de promos se calcula sólo sobre el precio base (ver arriba):
    // el recargo por personalización no se promociona.
    const createdDetails = await OrderDetail.bulkCreate(
      resolvedItems.map((resolved) => ({
        orderId: order.id,
        productId: resolved.item.productId,
        quantity: resolved.item.quantity,
        unitPrice: resolved.unitPrice,
      })),
      { transaction: t, returning: true },
    );

    // Snapshot histórico de personalizaciones (nombre + precio al momento de
    // la compra): un cambio posterior de las opciones del producto no altera
    // los pedidos anteriores.
    const customizationRows = resolvedItems.flatMap((resolved, index) => {
      const detailId = createdDetails[index]?.id;
      if (!detailId) return [];
      return resolved.customizations.map((customization) => ({
        orderDetailId: detailId,
        ...customization,
      }));
    });
    if (customizationRows.length > 0) {
      await OrderDetailCustomization.bulkCreate(customizationRows, { transaction: t });
    }

    // Snapshot del consumo de ingredientes: permite restituir exactamente lo
    // consumido aunque la receta cambie después.
    const ingredientSnapshotRows = createdDetails.flatMap((detail, index) =>
      (itemIngredientConsumption[index] ?? []).map((entry) => ({
        orderDetailId: detail.id,
        ingredientId: entry.ingredientId,
        ingredientName: entry.ingredientName,
        unit: entry.unit,
        quantity: entry.quantity,
      })),
    );
    if (ingredientSnapshotRows.length > 0) {
      await OrderDetailIngredient.bulkCreate(ingredientSnapshotRows, { transaction: t });
    }

    const now = new Date();
    // El offset de 1 ms no es un instante inventado: rompe el empate entre las
    // filas para que ORDER BY dateTime sea determinista. No usar el mismo `now`
    // en las dos filas.
    const historyRows = [
      { orderId: order.id, status: initialStatus, dateTime: now },
    ];
    if (confirmedStatus) {
      historyRows.push({
        orderId: order.id,
        status: confirmedStatus,
        dateTime: new Date(now.getTime() + 1),
      });
    }
    await StatusHistory.bulkCreate(historyRows, { transaction: t });

    await order.update(
      { currentStatus: confirmedStatus ?? initialStatus },
      { transaction: t },
    );

    return Order.findByPk(order.id, {
      attributes: ORDER_ATTRIBUTES,
      include: [ORDER_DETAIL_INCLUDE, ORDER_PROMOTIONS_INCLUDE, STATUS_INCLUDE, USER_INCLUDE, BRANCH_INCLUDE],
      transaction: t,
    });
  });

  if (!order) {
    throw new ApiError('INTERNAL', 'El pedido se creó pero no pudo recuperarse.', 500);
  }

  // El pedido ya quedó Confirmado. Enviamos el comprobante por mail fuera de la
  // transacción, fire-and-forget: no bloquea la respuesta si el SMTP tarda/falla.
  void sendOrderTicketEmail(order);

  // Notificaciones por WebSocket: Nuevo pedido y alertas de stock para administradores
  const branchName = (order as unknown as { branch?: { name: string } }).branch?.name || 'Sucursal';
  void notifyAdmin({
    title: `Nuevo Pedido #${order.id.slice(0, 8).toUpperCase()}`,
    message: `Ingresó un nuevo pedido por $${Number(order.total).toLocaleString('es-AR')} en ${branchName}.`,
    type: 'order_new',
    link: '/admin/pedidos',
    metadata: { orderId: order.id, branchId: order.branchId },
  });

  for (const alert of lowStockAlerts) {
    const isOut = alert.remainingStock <= 0;
    void notifyAdmin({
      title: isOut ? `Stock Agotado: ${alert.productName}` : `Stock Bajo: ${alert.productName}`,
      message: isOut ? `${alert.productName} se ha agotado en ${branchName}.` : `${alert.productName} quedó con solo ${alert.remainingStock} u. en ${branchName}.`,
      type: 'stock_alert',
      link: `/admin/stock?branchId=${order.branchId}&alert=${isOut ? 'out' : 'low'}`,
      metadata: { orderId: order.id, branchId: order.branchId, remainingStock: alert.remainingStock },
    });
  }

    // Notificación de socket en tiempo real directa a dashboards de administradores y sala privada del cliente
  const io = (await import('../socket')).getIO();
  if (io) {
    io.to('admins').emit('order:created', {
      orderId: order.id,
      branchId: order.branchId,
      total: order.total,
    });
    if (order.userId) {
      io.to(`user_${order.userId}`).emit('order:created', {
        orderId: order.id,
        branchId: order.branchId,
        total: order.total,
      });
    }
  }

  // Descuento de stock en tiempo real hacia todos los clientes y administradores
  const orderedProductIds: string[] = Array.from(new Set(input.items.map((i) => i.productId)));
  broadcastStockUpdate({
    productIds: orderedProductIds,
    branchId: order.branchId,
    reason: 'order_created',
  });

  return order;
};

// Estimación de solo lectura para el checkout: misma fórmula que createOrder
// pero sin locks, sin reserva de stock y sin crear nada.
export const previewEstimate = async (input: EstimatePreviewInput, authUserId?: string) => {
  const settings = await getSettings();
  if (settings.storePaused) {
    throw new ApiError('STORE_PAUSED', settings.storePausedMessage, 400);
  }
  const productIds = input.items.map((i) => i.productId);
  const products = await Product.findAll({
    where: { id: productIds },
    attributes: ['id', 'prepTimeMinutes'],
  });
  const productMap = new Map(products.map((p) => [p.id, p]));
  for (const item of input.items) {
    if (!productMap.has(item.productId)) {
      throw new ApiError('PRODUCT_NOT_FOUND', `Producto ${item.productId} no encontrado.`, 404);
    }
  }
  const prepMinutes = Math.max(
    settings.basePrepTimeMinutes,
    maxPrepMinutes(
      input.items.map((item) => {
        const p = productMap.get(item.productId)! as unknown as { prepTimeMinutes?: number | null };
        return p.prepTimeMinutes ?? settings.basePrepTimeMinutes;
      }),
    ),
  );
  const resolved = await resolveOrderBranch(
    input.branchId ?? null,
    authUserId,
    input.deliveryAddress ?? null,
    input.items,
  );
  const branchRow = await Branch.findByPk(resolved.branchId, { attributes: ['name'] });
  const hasAddress = (input.deliveryAddress?.trim() ?? '').length >= 5;
  const tripMinutes = hasAddress ? resolved.tripMin : null;
  const totalMinutes = prepMinutes + (tripMinutes ?? 0);
  return {
    branchId: resolved.branchId,
    branchName: branchRow?.name ?? 'Sucursal',
    prepMinutes,
    tripMinutes,
    totalMinutes,
    estimatedDeliveryAt: buildEstimatedDeliveryAt(new Date(), prepMinutes, tripMinutes),
  };
};

const sendOrderTicketEmail = async (order: Order): Promise<void> => {
  const email = (order as unknown as { user?: { email?: string | null } | null }).user?.email;
  if (!email) {
    logger.warn({ orderId: order.id }, 'Pedido sin email de usuario: no se envía comprobante.');
    return;
  }
  try {
    const pdf = await generateOrderPdf(order as unknown as TicketOrderData);
    await sendOrderConfirmationEmail(email, pdf, order.id);
  } catch (error) {
    logger.error({ orderId: order.id, error }, 'No se pudo enviar el comprobante de pago.');
  }
};

export const getOrderById = async (id: string, authUserId?: string, isAdmin?: boolean) => {
  const order = await Order.findByPk(id, {
    attributes: ORDER_ATTRIBUTES,
    include: [ORDER_DETAIL_INCLUDE, ORDER_PROMOTIONS_INCLUDE, STATUS_INCLUDE, USER_INCLUDE, BRANCH_INCLUDE],
  });
  if (!order) {
    throw new ApiError('NOT_FOUND', 'Pedido no encontrado.', 404);
  }
  if (!authUserId) {
    throw new ApiError('UNAUTHORIZED', 'No autenticado.', 401);
  }
  if (!isAdmin) {
    const ownerId = (order as unknown as { userId: string | null }).userId;
    if (!ownerId || ownerId !== authUserId) {
      throw new ApiError('FORBIDDEN', 'No tenés permiso para ver este pedido.', 403);
    }
  }
  return order;
};

/**
 * Valida el motivo cuando el pedido pasa a un estado de cancelación.
 * Lanza el ZodError original para que el errorHandler responda con el mismo
 * formato 400 VALIDATION_ERROR que el resto de los bodies.
 */
const parseCancellationReason = (reason?: string): string => {
  // Se valida dentro de un objeto para que el issue tenga path 'reason' y el
  // errorHandler devuelva issues[0].field === 'reason'.
  const parsed = z.object({ reason: cancellationReasonSchema }).safeParse({ reason });
  if (!parsed.success) throw parsed.error;
  return parsed.data.reason;
};

export const updateOrderStatus = async (
  id: string,
  nextStatus: string,
  reason?: string,
) => {
  const config = await getOrderStatusConfig();
  // Estado fuera del catálogo configurado: mismo contrato de error que el
  // z.enum histórico (400 VALIDATION_ERROR con issues[0].field === 'status').
  assertStatusInCatalog(nextStatus, config);

  return sequelize.transaction(async (t) => {
    // lock UPDATE (SELECT ... FOR UPDATE) serializa transiciones concurrentes sobre el
    // mismo pedido. Sin el, dos admins que transicionan a la vez leen el mismo
    // current_status, ambos validan y ambos escriben: se pierde una transicion y queda
    // una fila de historial duplicada.
    const order = await Order.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!order) {
      throw new ApiError('NOT_FOUND', 'Pedido no encontrado.', 404);
    }

    const currentStatus = order.currentStatus as string;
    const allowed = config.transitions.get(currentStatus) ?? [];

    if (!allowed.includes(nextStatus)) {
      const detail = allowed.length
        ? `Estados válidos desde '${currentStatus}': ${allowed.join(', ')}.`
        : `'${currentStatus}' es un estado terminal y no admite cambios.`;
      throw new ApiError(
        'ORDER_INVALID_TRANSITION',
        `No se puede pasar de '${currentStatus}' a '${nextStatus}'. ${detail}`,
        400,
      );
    }

    const isCancellation = config.byName.get(nextStatus)?.isCancellation ?? false;
    const normalizedReason = isCancellation
      ? parseCancellationReason(reason)
      : '';

    await applyStatusChange(order, nextStatus, t, config, normalizedReason);

    const updatedOrder = await Order.findByPk(order.id, {
      attributes: ORDER_ATTRIBUTES,
      include: [ORDER_DETAIL_INCLUDE, ORDER_PROMOTIONS_INCLUDE, STATUS_INCLUDE, USER_INCLUDE, BRANCH_INCLUDE],
      transaction: t,
    });

    if (updatedOrder) {
      const isCancelled = config.byName.get(nextStatus)?.isCancellation;
      if (updatedOrder.userId) {
        void notifyUser(updatedOrder.userId, {
          title: isCancelled ? `Pedido Cancelado #${updatedOrder.id.slice(0, 8).toUpperCase()}` : `Pedido #${updatedOrder.id.slice(0, 8).toUpperCase()}`,
          message: isCancelled
            ? `Tu pedido ha sido cancelado.`
            : `Tu pedido cambió de estado a: "${nextStatus}".`,
          type: isCancelled ? 'order_cancelled' : 'order_status',
          link: `/seguimiento/${updatedOrder.id}`,
          metadata: { orderId: updatedOrder.id, status: nextStatus },
        });
      }

      const branchName = (updatedOrder as unknown as { branch?: { name: string } }).branch?.name || 'Sucursal';
      if (isCancelled) {
        void notifyAdmin({
          title: `Pedido Cancelado #${updatedOrder.id.slice(0, 8).toUpperCase()}`,
          message: `El pedido en ${branchName} fue cancelado (${nextStatus}).`,
          type: 'order_cancelled',
          link: '/admin/pedidos',
          metadata: { orderId: updatedOrder.id, branchId: updatedOrder.branchId, status: nextStatus },
        });
        const restoredProductIds = [
          ...new Set((updatedOrder.orderDetails ?? []).map((d) => d.productId)),
        ].filter((id) => typeof id === 'string' && id.length > 0);
        broadcastStockUpdate({
          productIds: restoredProductIds,
          branchId: updatedOrder.branchId,
          reason: 'order_cancelled',
        });
      }

      // Emisión reactiva en tiempo real a dashboards
      const io = (await import('../socket')).getIO();
      if (io) {
        io.to('admins').emit('order:updated', {
          orderId: updatedOrder.id,
          status: nextStatus,
          branchId: updatedOrder.branchId,
        });
        if (updatedOrder.userId) {
          io.to(`user_${updatedOrder.userId}`).emit('order:updated', {
            orderId: updatedOrder.id,
            status: nextStatus,
          });
        }
      }
    }

    return updatedOrder;
  });
};

/**
 * Aplica el efecto de un cambio de estado ya validado: actualiza current_status,
 * libera el stock reservado si el pedido se cancela y registra la fila de
 * historial. Debe llamarse dentro de una transacción con el pedido ya lockeado.
 *
 * La comparten el flujo del administrador (updateOrderStatus) y el del cliente
 * (cancelOrderByClient) para que la restitución de stock y el historial no
 * diverjan entre ambos caminos.
 */
const applyStatusChange = async (
  order: Order,
  nextStatus: string,
  t: Transaction,
  config: OrderStatusConfig,
  reason = '',
) => {
  const statusDef = config.byName.get(nextStatus);
  const isCancellation = statusDef?.isCancellation ?? false;

  // Al salir a la calle el prep ya no cuenta: el ETA pasa a ser ahora + viaje.
  // El rol `triggersDeliveryEta` marca cuál es ese estado (configurable). Si
  // el viaje es desconocido (retiro o sin ruta) se conserva el ETA original.
  const changes: Record<string, unknown> = { currentStatus: nextStatus };
  if (statusDef?.triggersDeliveryEta) {
    const typed = order as unknown as { estimatedTripMin: number | null };
    if (typed.estimatedTripMin != null) {
      changes.estimatedDeliveryAt = new Date(
        Date.now() + typed.estimatedTripMin * 60_000,
      );
    }
  }
  // El motivo ya viene validado (15-250) desde updateOrderStatus o
  // cancelOrderByClient; en transiciones normales se ignora.
  if (isCancellation) changes.cancellationReason = reason;

  await order.update(changes, { transaction: t });

  // Si el pedido pasa a un estado marcado como cancelación se libera el stock.
  // Los ingredientes se restituyen desde el snapshot del pedido; los detalles
  // sin snapshot (pedidos anteriores a la migración o productos legacy) usan
  // el camino histórico de branch_products.
  if (statusDef?.isCancellation) {
    const details = await OrderDetail.findAll({
      where: { orderId: order.id },
      attributes: ['id', 'productId', 'quantity'],
      transaction: t,
    });
    const orderBranchId = (order as unknown as { branchId: string }).branchId;
    const detailIds = details.map((detail) => detail.id);
    const snapshots =
      detailIds.length > 0
        ? await OrderDetailIngredient.findAll({
            where: { orderDetailId: { [Op.in]: detailIds } },
            attributes: ['orderDetailId', 'ingredientId', 'quantity'],
            transaction: t,
          })
        : [];

    for (const snapshot of snapshots) {
      if (!snapshot.ingredientId) continue;
      await BranchIngredient.increment('stock', {
        by: snapshot.quantity,
        where: { branchId: orderBranchId, ingredientId: snapshot.ingredientId },
        transaction: t,
      });
    }

    const detailIdsWithSnapshot = new Set(
      snapshots.map((snapshot) => snapshot.orderDetailId),
    );
    for (const detail of details) {
      if (detailIdsWithSnapshot.has(detail.id)) continue;
      if (!detail.productId) continue;
      // increment es atómico y no supera el stock original gracias al lock de createOrder
      await BranchProduct.increment('stock', {
        by: detail.quantity,
        where: { branchId: orderBranchId, productId: detail.productId },
        transaction: t,
      });
      await Product.increment('stock', {
        by: detail.quantity,
        where: { id: detail.productId },
        transaction: t,
      });
    }
  }


    if (statusDef?.isCancellation) {
      // Restituir uso de cupón si el pedido tenía uno
      const couponPromos = await OrderPromotion.findAll({
        where: { orderId: order.id, promotionType: 'coupon' },
        attributes: ['couponId'],
        transaction: t,
      });
      for (const cp of couponPromos) {
        if (cp.couponId) {
          const coupon = await Coupon.findByPk(cp.couponId, { transaction: t });
          if (coupon && coupon.currentUses > 0) {
            await coupon.decrement('currentUses', { by: 1, transaction: t });
          }
        }
      }
    }

  await StatusHistory.create(
    { orderId: order.id, status: nextStatus, dateTime: new Date() },
    { transaction: t },
  );
};

/**
 * Cancelación iniciada por el propio cliente.
 *
 * Reglas (centralizadas acá, nunca delegadas al frontend):
 * - el pedido tiene que existir (404);
 * - el usuario autenticado tiene que ser el dueño (403);
 * - el estado tiene que permitir cancelación del cliente (Pendiente/Confirmado),
 *   si no 400 ORDER_NOT_CANCELLABLE. A partir de 'En preparación' sólo el
 *   administrador puede cancelar.
 *
 * Se toma el lock de la fila, así que una segunda cancelación concurrente lee el
 * estado ya en 'Cancelado' y cae en la validación de estado: el stock se restituye
 * exactamente una vez.
 */
export const cancelOrderByClient = async (
  id: string,
  authUserId: string,
  reason?: string,
) => {
  const config = await getOrderStatusConfig();
  return sequelize.transaction(async (t) => {
    const order = await Order.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!order) {
      throw new ApiError('NOT_FOUND', 'Pedido no encontrado.', 404);
    }

    const ownerId = (order as unknown as { userId: string | null }).userId;
    if (!ownerId || ownerId !== authUserId) {
      throw new ApiError('FORBIDDEN', 'No tenés permiso para cancelar este pedido.', 403);
    }

    const currentStatus = order.currentStatus as string;
    if (!config.clientCancellable.includes(currentStatus)) {
      throw new ApiError(
        'ORDER_NOT_CANCELLABLE',
        `No podés cancelar un pedido en estado '${currentStatus}': este estado no permite la cancelación por parte del cliente.`,
        400,
      );
    }

    const cancellationStatus = config.cancellation?.name;
    if (!cancellationStatus) {
      throw new ApiError(
        'ORDER_STATUS_NOT_CONFIGURED',
        'No hay un estado de cancelación configurado.',
        500,
      );
    }
    const normalizedReason = parseCancellationReason(reason);
    await applyStatusChange(
      order,
      cancellationStatus,
      t,
      config,
      normalizedReason,
    );

    const cancelledOrder = await Order.findByPk(order.id, {
      attributes: ORDER_ATTRIBUTES,
      include: [ORDER_DETAIL_INCLUDE, ORDER_PROMOTIONS_INCLUDE, STATUS_INCLUDE, USER_INCLUDE, BRANCH_INCLUDE],
      transaction: t,
    });

    if (cancelledOrder) {
      void notifyAdmin({
        title: `Pedido Cancelado #${cancelledOrder.id.slice(0, 8).toUpperCase()}`,
        message: `El cliente canceló el pedido por $${Number(cancelledOrder.total).toLocaleString('es-AR')}.`,
        type: 'order_cancelled',
        link: '/admin/pedidos',
        metadata: { orderId: cancelledOrder.id, branchId: cancelledOrder.branchId },
      });

      if (cancelledOrder.userId) {
        void notifyUser(cancelledOrder.userId, {
          title: `Pedido Cancelado #${cancelledOrder.id.slice(0, 8).toUpperCase()}`,
          message: 'Has cancelado tu pedido exitosamente.',
          type: 'order_cancelled',
          link: `/seguimiento/${cancelledOrder.id}`,
          metadata: { orderId: cancelledOrder.id },
        });
      }

      const io = (await import('../socket')).getIO();
      if (io) {
        io.to('admins').emit('order:updated', {
          orderId: cancelledOrder.id,
          status: cancellationStatus,
          branchId: cancelledOrder.branchId,
        });
        if (cancelledOrder.userId) {
          io.to(`user_${cancelledOrder.userId}`).emit('order:updated', {
            orderId: cancelledOrder.id,
            status: cancellationStatus,
          });
        }
      }

      const restoredProductIds = [
        ...new Set((cancelledOrder.orderDetails ?? []).map((d) => d.productId)),
      ].filter((id) => typeof id === 'string' && id.length > 0);
      broadcastStockUpdate({
        productIds: restoredProductIds,
        branchId: cancelledOrder.branchId,
        reason: 'order_cancelled',
      });
    }

    return cancelledOrder;
  });
};

export const getOrderStats = async (authUserId?: string, isAdmin?: boolean) => {
  const orderWhere: Record<string, unknown> = {};
  if (authUserId && !isAdmin) orderWhere.userId = authUserId;

  const [totalOrders, totalSpent, favoriteRaw] = await Promise.all([
    Order.count({ where: orderWhere }),
    Order.sum('total', { where: orderWhere }),
    OrderDetail.findAll({
      attributes: [
        'productId',
        [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQty'],
      ],
      include: [{
        model: Order,
        as: 'order',
        attributes: [],
        where: orderWhere,
      }],
      group: ['productId'],
      order: [[sequelize.fn('SUM', sequelize.col('quantity')), 'DESC']],
      limit: 1,
      raw: true,
    }),
  ]);

  const favoriteProduct = (favoriteRaw as unknown as { productId: string; totalQty: number }[])?.[0];

  let favoriteName = '—';
  if (favoriteProduct) {
    const product = await Product.findByPk(favoriteProduct.productId, { attributes: ['name'] });
    favoriteName = product ? `${(product as unknown as { name: string }).name} (${favoriteProduct.totalQty}×)` : '—';
  }

  const spent = totalSpent ?? 0;
  const count = totalOrders ?? 0;

  return {
    totalOrders: count,
    totalSpent: spent,
    averageTicket: count > 0 ? Math.round(spent / count) : 0,
    favoriteProduct: favoriteName,
  };
};

export type TopProductsPeriod = 'day' | 'week' | 'month';

const TOP_PRODUCTS_PERIOD_DAYS: Record<TopProductsPeriod, number> = {
  day: 1,
  week: 7,
  month: 30,
};

const resolveMonthRange = (month?: string): { start: Date; end: Date } => {
  const match = /^(\d{4})-(\d{2})$/.exec(month ?? '');
  const monthIndex = match ? Number(match[2]) - 1 : -1;
  if (match && monthIndex >= 0 && monthIndex <= 11) {
    return {
      start: new Date(Number(match[1]), monthIndex, 1),
      end: new Date(Number(match[1]), monthIndex + 1, 1),
    };
  }
  const now = new Date();
  return {
    start: new Date(now.getFullYear(), now.getMonth(), 1),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
  };
};

export const getTopProducts = async (
  limit = 8,
  authUserId?: string,
  isAdmin?: boolean,
  period?: TopProductsPeriod,
  month?: string,
  week?: number,
) => {
  const { nonSale } = await getOrderStatusConfig();
  const orderWhere: Record<string, unknown> = {
    currentStatus: { [Op.notIn]: nonSale },
  };
  if (authUserId && !isAdmin) orderWhere.userId = authUserId;
  if (period === 'month') {
    const range = resolveMonthRange(month);
    orderWhere.creationDate = { [Op.gte]: range.start, [Op.lt]: range.end };
  } else if (period === 'week' && /^\d{4}-\d{2}$/.test(month ?? '')) {
    const range = resolveMonthRange(month);
    if (week !== undefined && week >= 1 && week <= 5) {
      const start = new Date(range.start.getTime() + (week - 1) * 7 * 24 * 60 * 60 * 1000);
      const end = new Date(
        Math.min(start.getTime() + 7 * 24 * 60 * 60 * 1000, range.end.getTime()),
      );
      orderWhere.creationDate = { [Op.gte]: start, [Op.lt]: end };
    } else {
      orderWhere.creationDate = { [Op.gte]: range.start, [Op.lt]: range.end };
    }
  } else if (period) {
    const days = TOP_PRODUCTS_PERIOD_DAYS[period];
    orderWhere.creationDate = {
      [Op.gte]: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
    };
  }

  const revenueExpr = sequelize.literal(
    'quantity * unit_price',
  );

  const rows = (await OrderDetail.findAll({
    attributes: [
      'productId',
      [sequelize.fn('SUM', revenueExpr), 'revenue'],
      [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity'],
    ],
    include: [{
      model: Order,
      as: 'order',
      attributes: [],
      where: orderWhere,
    }],
    group: ['productId'],
    order: [[sequelize.fn('SUM', revenueExpr), 'DESC']],
    limit,
    raw: true,
  })) as unknown as {
    productId: string;
    revenue: string | number;
    totalQuantity: string | number;
  }[];

  const productIds = rows
    .map((row) => row.productId)
    .filter((id): id is string => Boolean(id));

  const products =
    productIds.length > 0
      ? await Product.findAll({ where: { id: productIds }, attributes: ['id', 'name'] })
      : [];

  const nameById = new Map(
    products.map((product) => {
      const typed = product as unknown as { id: string; name: string };
      return [typed.id, typed.name];
    }),
  );

  return rows.map((row) => ({
    productId: row.productId,
    name: nameById.get(row.productId) ?? 'Producto eliminado',
    revenue: Math.round(Number(row.revenue ?? 0)),
    totalQuantity: Number(row.totalQuantity ?? 0),
  }));
};

export const listOrders = async (query: ListOrdersQuery, authUserId?: string, isAdmin?: boolean) => {
  const { page = 1, limit = 20, status, branchId, search } = query;

  // El filtro de estado se valida contra el catálogo configurado (antes lo
  // resolvía el z.enum del schema); conserva el contrato 400/field='status'.
  if (status) assertStatusInCatalog(status, await getOrderStatusConfig());

  const where: Record<string, unknown> = {};
  if (status) where.currentStatus = status;
  if (branchId) where.branchId = branchId;
  if (authUserId && !isAdmin) where.userId = authUserId;

  const userInclude = search
    ? {
        model: User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name', 'email'],
        where: {
          [Op.or]: [
            { first_name: { [Op.iLike]: `%${search}%` } },
            { last_name: { [Op.iLike]: `%${search}%` } },
            { email: { [Op.iLike]: `%${search}%` } },
          ],
        },
        required: true,
      }
    : USER_INCLUDE;

  const include = [ORDER_DETAIL_INCLUDE, ORDER_PROMOTIONS_INCLUDE, STATUS_INCLUDE, userInclude, BRANCH_INCLUDE];

  const [rows, count] = await Promise.all([
    Order.findAll({
      where,
      attributes: ORDER_ATTRIBUTES,
      include,
      order: [['creationDate', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    }),
    Order.count({ where, include: search ? [userInclude] : undefined }),
  ]);

  return buildPaginatedResponse(rows, page, limit, count);
};

export interface BirthdayBenefitStatus {
  enabled: boolean;
  isBirthday: boolean;
  alreadyUsed: boolean;
  isEligible: boolean;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validityDays: number;
}

export const getBirthdayBenefitStatus = async (userId?: string | null): Promise<BirthdayBenefitStatus> => {
  const settings = await getSettings();
  const defaultStatus: BirthdayBenefitStatus = {
    enabled: settings.birthdayDiscountEnabled,
    isBirthday: false,
    alreadyUsed: false,
    isEligible: false,
    discountType: settings.birthdayDiscountType,
    discountValue: settings.birthdayDiscountValue,
    validityDays: settings.birthdayValidityDays,
  };

  if (!settings.birthdayDiscountEnabled || !userId) {
    return defaultStatus;
  }

  const user = await User.findByPk(userId, { attributes: ['id', 'birth_date'] });
  const birthDateVal = (user as unknown as { birth_date?: Date | string | null })?.birth_date;
  const isBirthday = Boolean(birthDateVal && checkIsBirthday(birthDateVal, settings.birthdayValidityDays));

  if (!isBirthday) {
    return {
      ...defaultStatus,
      isBirthday: false,
      isEligible: false,
    };
  }

  const currentYear = new Date().getFullYear();
  const startOfYear = new Date(currentYear, 0, 1);
  const { nonSale } = await getOrderStatusConfig();
  const usedCount = await OrderPromotion.count({
    where: {
      promotionType: 'birthday',
      createdAt: { [Op.gte]: startOfYear },
    },
    include: [{
      model: Order,
      as: 'order',
      where: {
        userId,
        currentStatus: { [Op.notIn]: nonSale },
      },
    }],
  });

  const alreadyUsed = usedCount > 0;
  return {
    enabled: true,
    isBirthday: true,
    alreadyUsed,
    isEligible: !alreadyUsed,
    discountType: settings.birthdayDiscountType,
    discountValue: settings.birthdayDiscountValue,
    validityDays: settings.birthdayValidityDays,
  };
};
