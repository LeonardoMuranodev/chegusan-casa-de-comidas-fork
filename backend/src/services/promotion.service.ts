import { broadcastPromotionChange, notifyClients } from '../socket';
import { Op } from 'sequelize';
import { Branch, Category, Product, ProductOption, Promotion } from '../models';
import {
  CreatePromotionInput,
  ListPromotionsQuery,
  PROMOTION_TYPE_DISCOUNT,
  PromotionProductOptionsQuery,
  PromotionType,
  UpdatePromotionInput,
} from '../schemas/promotion.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { getPromotionStockMap } from './branchStock.service';
import { AdminScope, assertBranchAccess } from './adminScope.service';
import { deleteImageByUrl } from './imageStorage.service';

export const DRINK_CATEGORY_NAME = 'Bebidas';

const PROMOTION_ATTRIBUTES = [
  'id',
  'name',
  'type',
  'description',
  'discountPercent',
  'validDays',
  'startTime',
  'endTime',
  'imageUrl',
  'isActive',
  'branchId',
  'createdAt',
  'updatedAt',
];

const PRODUCTS_INCLUDE = {
  model: Product,
  as: 'products',
  attributes: ['id', 'name', 'price', 'imageUrl', 'isAvailable', 'stock'],
  through: { attributes: [] },
};

const ACTIVE_PRODUCTS_INCLUDE = {
  ...PRODUCTS_INCLUDE,
  include: [
    {
      model: Category,
      as: 'category',
      attributes: [],
      where: { isActive: true },
      required: true,
    },
  ],
};

const BRANCH_INCLUDE = {
  model: Branch,
  as: 'branch',
  attributes: ['id', 'name'],
};

const LIVE_PRODUCTS_INCLUDE = {
  ...ACTIVE_PRODUCTS_INCLUDE,
  where: { isAvailable: true },
};

/**
 * Producto que conforma un combo. Solo se expone para promociones de tipo
 * 'combo': el cliente necesita conocer el conjunto exacto (y su stock) para
 * ofrecerlos juntos y descontar únicamente si están todos en el carrito.
 */
export interface PublicPromotionProduct {
  id: string;
  name: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  stock: number;
  hasOptions: boolean;
}

export interface PublicPromotion {
  id: string;
  name: string;
  type: PromotionType;
  description: string | null;
  discountPercent: number | null;
  validDays: number[];
  startTime: string;
  endTime: string;
  imageUrl: string | null;
  isLive: boolean;
  /** Presente solo en promociones de tipo 'combo'. */
  products?: PublicPromotionProduct[];
}

const normalizeTime = (time: string): string => String(time || '').slice(0, 5).padStart(5, '0');

export const isPromotionLive = (
  promotion: Pick<Promotion, 'isActive' | 'validDays' | 'startTime' | 'endTime'>,
  now: Date = new Date(),
): boolean => {
  if (!promotion.isActive) return false;
  if (!promotion.validDays.includes(now.getDay())) return false;
  const current = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const start = normalizeTime(promotion.startTime);
  const end = normalizeTime(promotion.endTime);
  return current >= start && current < end;
};

export const round2 = (n: number): number => Math.round(n * 100) / 100;

const serializePublicPromotion = (
  promotion: Promotion,
  now: Date,
  hasOptions: Set<string> = new Set(),
  comboStock: Map<string, number> = new Map(),
): PublicPromotion => {
  const serialized: PublicPromotion = {
    id: promotion.id,
    name: promotion.name,
    type: promotion.type as PromotionType,
    description: promotion.description,
    discountPercent: resolveDiscount(promotion.type as PromotionType, promotion.discountPercent),
    validDays: promotion.validDays,
    startTime: promotion.startTime,
    endTime: promotion.endTime,
    imageUrl: promotion.imageUrl,
    isLive: isPromotionLive(promotion, now),
  };

  if (serialized.type === 'combo') {
    serialized.products = (promotion.products ?? []).map((product) => ({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      imageUrl: product.imageUrl,
      isAvailable: product.isAvailable,
      // El stock del combo no sale de products.stock (columna legacy que ya no
      // se mantiene): se calcula desde la receta y el stock de ingredientes.
      stock: comboStock.get(product.id) ?? product.stock,
      hasOptions: hasOptions.has(product.id),
    }));
  }

  return serialized;
};

/** Productos de todas las promociones de tipo combo de la lista. */
const collectComboProducts = (promotions: Promotion[]): Product[] =>
  promotions
    .filter((promotion) => promotion.type === 'combo')
    .flatMap((promotion) => promotion.products ?? []);

/**
 * Stock real de los productos que conforman un combo, calculado desde la receta
 * y el stock de ingredientes por sucursal. Respeta el alcance de la promo:
 * si tiene branchId usa esa sucursal; si es global usa el máximo entre las
 * sucursales activas.
 */
const resolveComboStockFor = async (promotion: Promotion): Promise<Map<string, number>> => {
  if (promotion.type !== 'combo') return new Map();
  const productIds = [...new Set((promotion.products ?? []).map((product) => product.id))];
  if (productIds.length === 0) return new Map();
  return getPromotionStockMap(productIds, promotion.branchId);
};

/** Ids de producto que tienen personalizaciones, para que el cliente no los agregue "a ciegas". */
const resolveHasOptionsForProducts = async (products: Product[]): Promise<Set<string>> => {
  const ids = [...new Set(products.map((product) => product.id))];
  if (ids.length === 0) return new Set();
  const options = await ProductOption.findAll({
    where: { productId: { [Op.in]: ids } },
    attributes: ['productId'],
  });
  return new Set(options.map((option) => option.productId));
};

const promotionBranchWhere = (branchId?: string): Record<string | symbol, unknown> =>
  branchId ? { [Op.or]: [{ branchId: null }, { branchId }] } : {};

const fetchLivePromotions = async (now: Date, branchId?: string): Promise<Promotion[]> => {
  const promotions = await Promotion.findAll({
    where: { isActive: true, ...promotionBranchWhere(branchId) },
    attributes: PROMOTION_ATTRIBUTES,
    include: [LIVE_PRODUCTS_INCLUDE],
    order: [['name', 'ASC']],
  });
  return promotions.filter((promotion) => isPromotionLive(promotion, now));
};

export const getActivePromotions = async (
  now: Date = new Date(),
  branchId?: string,
): Promise<PublicPromotion[]> => {
  const promotions = await Promotion.findAll({
    where: { isActive: true, ...promotionBranchWhere(branchId) },
    attributes: PROMOTION_ATTRIBUTES,
    include: [LIVE_PRODUCTS_INCLUDE],
    order: [['name', 'ASC']],
  });
  const [hasOptions, comboStocks] = await Promise.all([
    resolveHasOptionsForProducts(collectComboProducts(promotions)),
    Promise.all(promotions.map(resolveComboStockFor)),
  ]);
  return promotions
    .map((promotion, index) =>
      serializePublicPromotion(promotion, now, hasOptions, comboStocks[index]),
    )
    .sort((a, b) => Number(b.isLive) - Number(a.isLive) || a.name.localeCompare(b.name));
};

export const getPublicPromotionById = async (id: string, now: Date = new Date()): Promise<PublicPromotion> => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  const reloaded = await promotion.reload({ attributes: PROMOTION_ATTRIBUTES, include: [LIVE_PRODUCTS_INCLUDE] });
  const [hasOptions, comboStock] = await Promise.all([
    resolveHasOptionsForProducts(reloaded.type === 'combo' ? (reloaded.products ?? []) : []),
    resolveComboStockFor(reloaded),
  ]);
  return serializePublicPromotion(reloaded, now, hasOptions, comboStock);
};

export const buildProductPromotionsMap = async (
  now: Date = new Date(),
  branchId?: string,
): Promise<Map<string, PublicPromotion[]>> => {
  const promotions = await fetchLivePromotions(now, branchId);
  const [hasOptions, comboStocks] = await Promise.all([
    resolveHasOptionsForProducts(collectComboProducts(promotions)),
    Promise.all(promotions.map(resolveComboStockFor)),
  ]);
  const map = new Map<string, PublicPromotion[]>();
  for (const [index, promotion] of promotions.entries()) {
    const publicPromotion = serializePublicPromotion(
      promotion,
      now,
      hasOptions,
      comboStocks[index],
    );
    for (const product of promotion.products ?? []) {
      const list = map.get(product.id) ?? [];
      list.push(publicPromotion);
      map.set(product.id, list);
    }
  }
  return map;
};

export const getDrinkProductIds = async (): Promise<Set<string>> => {
  const products = await Product.findAll({
    attributes: ['id'],
    include: [
      { model: Category, as: 'category', where: { name: DRINK_CATEGORY_NAME }, attributes: [] },
    ],
  });
  return new Set(products.map((product) => product.id));
};

export interface AppliedLinePromotion {
  promotionId: string;
  name: string;
  type: PromotionType;
  discountPercent: number | null;
  amount: number;
  units: number;
  source: 'line';
}

export interface AppliedComboPromotion {
  promotionId: string;
  name: string;
  type: 'combo';
  discountPercent: number | null;
  amount: number;
  units: number;
  source: 'combo';
  sets: number;
  productIds: string[];
}

export interface AppliedBirthdayPromotion {
  promotionId: string | null;
  name: string;
  type: 'birthday';
  discountPercent: number | null;
  amount: number;
  units: number;
  source: 'birthday';
}

export interface AppliedCouponPromotion {
  promotionId: string | null;
  couponId: string;
  name: string;
  type: 'coupon';
  discountPercent: number | null;
  amount: number;
  units: number;
  source: 'coupon';
}

export type AppliedPromotion = AppliedLinePromotion | AppliedComboPromotion | AppliedBirthdayPromotion | AppliedCouponPromotion;

interface BestLinePromotion {
  promotion: PublicPromotion;
  amount: number;
}

export const computeBestLinePromotion = (
  price: number,
  quantity: number,
  promotions: PublicPromotion[],
  isDrink: boolean,
): BestLinePromotion | null => {
  let best: BestLinePromotion | null = null;
  for (const promotion of promotions) {
    if (promotion.type === 'happy_hour' && !isDrink) continue;
    const amount =
      promotion.type === 'two_for_one'
        ? Math.floor(quantity / 2) * price
        : (price * quantity * (promotion.discountPercent ?? PROMOTION_TYPE_DISCOUNT[promotion.type] ?? 0)) / 100;
    const rounded = Math.round(amount * 100) / 100;
    if (rounded > 0 && (!best || rounded > best.amount)) {
      best = { promotion, amount: rounded };
    }
  }
  return best;
};

export const computeBestLineDiscount = (
  price: number,
  quantity: number,
  promotions: PublicPromotion[],
  isDrink: boolean,
): number => computeBestLinePromotion(price, quantity, promotions, isDrink)?.amount ?? 0;

export interface ComboDiscountBreakdown {
  promotionId: string;
  name: string;
  /** Cantidad de combos completos aplicados. */
  sets: number;
  amount: number;
  /** Productos que conforman el combo (1 unidad de cada uno). */
  productIds: string[];
  discountPercent: number | null;
}

export interface OrderDiscountResult {
  total: number;
  /** Combos efectivamente aplicados (vacío si convino aplicar solo promos de línea). */
  combos: ComboDiscountBreakdown[];
  appliedPromotions: AppliedPromotion[];
}

/**
 * Descuento total de un pedido resolviendo las promociones de tipo combo a
 * nivel pedido: un combo solo aplica si están TODOS sus productos en el carrito
 * y nunca se apila con las promociones individuales. Se evalúan dos estrategias
 * y se toma la mejor para el cliente:
 *   A) solo promociones de línea (2x1 / off_15 / happy_hour);
 *   B) combos (greedy por mejor descuento por set) + promociones de línea sobre
 *      las unidades que no consumió ningún combo.
 */
export const computeOrderDiscount = (
  items: { productId: string; quantity: number }[],
  productPrices: Map<string, number>,
  promotionsMap: Map<string, PublicPromotion[]>,
  drinkIds: Set<string>,
  strategy: 'BEST_BENEFIT' | 'STACKABLE' = 'BEST_BENEFIT',
): OrderDiscountResult => {
  const quantityByProduct = new Map<string, number>();
  for (const item of items) {
    quantityByProduct.set(
      item.productId,
      (quantityByProduct.get(item.productId) ?? 0) + item.quantity,
    );
  }

  const linePromotionsByProduct = new Map<string, PublicPromotion[]>();
  const comboPromotions = new Map<string, PublicPromotion>();
  for (const [productId, promotions] of promotionsMap) {
    const line: PublicPromotion[] = [];
    for (const promotion of promotions) {
      if (promotion.type === 'combo') {
        if ((promotion.products?.length ?? 0) >= 2) comboPromotions.set(promotion.id, promotion);
      } else {
        line.push(promotion);
      }
    }
    linePromotionsByProduct.set(productId, line);
  }

  const lineDiscountsFor = (
    remaining: Map<string, number>,
  ): { total: number; applied: AppliedLinePromotion[] } => {
    let total = 0;
    const appliedByPromotion = new Map<string, AppliedLinePromotion>();
    for (const [productId, quantity] of remaining) {
      if (quantity <= 0) continue;
      const best = computeBestLinePromotion(
        productPrices.get(productId) ?? 0,
        quantity,
        linePromotionsByProduct.get(productId) ?? [],
        drinkIds.has(productId),
      );
      if (!best) continue;
      total += best.amount;
      const existing = appliedByPromotion.get(best.promotion.id);
      if (existing) {
        existing.amount = round2(existing.amount + best.amount);
        existing.units += quantity;
      } else {
        appliedByPromotion.set(best.promotion.id, {
          promotionId: best.promotion.id,
          name: best.promotion.name,
          type: best.promotion.type,
          discountPercent: best.promotion.discountPercent,
          amount: best.amount,
          units: quantity,
          source: 'line',
        });
      }
    }
    return { total: round2(total), applied: [...appliedByPromotion.values()] };
  };

  // Estrategia A: sin combos.
  const lineOnly = lineDiscountsFor(quantityByProduct);
  const lineOnlyTotal = lineOnly.total;

  // Estrategia B: combos primero (mejor descuento por set), luego líneas sobrantes.
  const comboCandidates = [...comboPromotions.values()]
    .map((promotion) => {
      const productIds = [...new Set((promotion.products ?? []).map((product) => product.id))];
      const perSetPrice = productIds.reduce(
        (sum, id) => sum + (productPrices.get(id) ?? 0),
        0,
      );
      const percent = promotion.discountPercent ?? PROMOTION_TYPE_DISCOUNT.combo ?? 0;
      return {
        promotionId: promotion.id,
        name: promotion.name,
        productIds,
        discountPercent: promotion.discountPercent,
        perSetDiscount: round2((perSetPrice * percent) / 100),
      };
    })
    .filter((candidate) => candidate.productIds.length >= 2 && candidate.perSetDiscount > 0)
    .sort((a, b) => b.perSetDiscount - a.perSetDiscount || a.name.localeCompare(b.name));

  const remaining = new Map(quantityByProduct);
  const appliedCombos: ComboDiscountBreakdown[] = [];
  for (const candidate of comboCandidates) {
    const sets = Math.min(...candidate.productIds.map((id) => remaining.get(id) ?? 0));
    if (sets <= 0) continue;
    for (const id of candidate.productIds) {
      remaining.set(id, (remaining.get(id) ?? 0) - sets);
    }
    appliedCombos.push({
      promotionId: candidate.promotionId,
      name: candidate.name,
      sets,
      amount: round2(sets * candidate.perSetDiscount),
      productIds: candidate.productIds,
      discountPercent: candidate.discountPercent,
    });
  }
  const leftoverLines = lineDiscountsFor(remaining);
  const withCombosTotal = round2(
    appliedCombos.reduce((sum, combo) => sum + combo.amount, 0) + leftoverLines.total,
  );

  if (strategy === 'STACKABLE') {
    const comboPromotionsList: AppliedComboPromotion[] = appliedCombos.map((combo) => ({
      promotionId: combo.promotionId,
      name: combo.name,
      type: 'combo',
      discountPercent: combo.discountPercent,
      amount: combo.amount,
      units: combo.sets * combo.productIds.length,
      source: 'combo',
      sets: combo.sets,
      productIds: combo.productIds,
    }));
    return {
      total: round2(appliedCombos.reduce((sum, combo) => sum + combo.amount, 0) + lineOnly.total),
      combos: appliedCombos,
      appliedPromotions: [...comboPromotionsList, ...lineOnly.applied],
    };
  }

  if (withCombosTotal >= round2(lineOnlyTotal)) {
    const comboPromotions: AppliedComboPromotion[] = appliedCombos.map((combo) => ({
      promotionId: combo.promotionId,
      name: combo.name,
      type: 'combo',
      discountPercent: combo.discountPercent,
      amount: combo.amount,
      units: combo.sets * combo.productIds.length,
      source: 'combo',
      sets: combo.sets,
      productIds: combo.productIds,
    }));
    return {
      total: withCombosTotal,
      combos: appliedCombos,
      appliedPromotions: [...comboPromotions, ...leftoverLines.applied],
    };
  }
  return {
    total: round2(lineOnlyTotal),
    combos: [],
    appliedPromotions: lineOnly.applied,
  };
};

const assertPromotionProducts = async (
  productIds: string[],
  type: string,
  branchId?: string | null,
): Promise<void> => {
  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds } },
    attributes: ['id', 'name'],
  });
  if (products.length !== productIds.length) {
    throw new ApiError('PRODUCT_NOT_FOUND', 'Uno o más productos seleccionados no existen.', 400);
  }

  const stockMap = await getPromotionStockMap(productIds, branchId);
  const outOfStock = products.filter((product) => (stockMap.get(product.id) ?? 0) <= 0);
  if (outOfStock.length > 0) {
    const names = outOfStock.map((product) => `"${product.name}"`).join(', ');
    throw new ApiError(
      'PRODUCT_OUT_OF_STOCK',
      `Los siguientes productos no tienen stock en el alcance de la promoción: ${names}.`,
      400,
      { productIds: outOfStock.map((product) => product.id) },
    );
  }

  if (type === 'combo' && new Set(productIds).size < 2) {
    throw new ApiError(
      'COMBO_MIN_PRODUCTS',
      'Un combo debe incluir al menos 2 productos distintos para poder agruparlos.',
      400,
    );
  }

  if (type === 'happy_hour') {
    const drinkIds = await getDrinkProductIds();
    const hasNonDrink = productIds.some((id) => !drinkIds.has(id));
    if (hasNonDrink) {
      throw new ApiError(
        'HAPPY_HOUR_DRINKS_ONLY',
        'En Happy Hour solo se pueden incluir bebidas de la categoría "Bebidas".',
        400,
      );
    }
  }
};

const assertBranchExists = async (branchId: string): Promise<void> => {
  const branch = await Branch.findByPk(branchId, { attributes: ['id'] });
  if (!branch) {
    throw new ApiError('BRANCH_NOT_FOUND', 'La sucursal seleccionada no existe.', 400);
  }
};

const resolveDiscount = (type: PromotionType, discountPercent: number | null | undefined): number | null =>
  PROMOTION_TYPE_DISCOUNT[type] ?? discountPercent ?? null;

export const listPromotions = async (query: ListPromotionsQuery, scope?: AdminScope) => {
  const { page = 1, limit = 20, isActive, search, branchId } = query;

  const where: Record<string | symbol, unknown> = {};
  if (isActive !== undefined) where.isActive = isActive === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };
  if (scope?.type === 'branch') {
    if (branchId) assertBranchAccess(scope, branchId);
    where[Op.or] = [{ branchId: null }, { branchId: scope.branchId }];
  } else if (branchId) {
    where.branchId = branchId;
  }

  const [rows, count] = await Promise.all([
    Promotion.findAll({
      where,
      attributes: PROMOTION_ATTRIBUTES,
      include: [PRODUCTS_INCLUDE, BRANCH_INCLUDE],
      order: [['name', 'ASC']],
      limit,
      offset: (page - 1) * limit,
    }),
    Promotion.count({ where }),
  ]);

  return buildPaginatedResponse(rows, page, limit, count);
};

const PROMOTION_PRODUCT_OPTION_ATTRIBUTES = [
  'id',
  'categoryId',
  'name',
  'price',
  'imageUrl',
  'stock',
  'isAvailable',
];

/**
 * Productos disponibles para asociar a una promoción, con el stock calculado
 * para su alcance (sucursal o máximo global). Incluye productos sin stock para
 * que el admin vea por qué no puede seleccionarlos.
 */
export const listPromotionProductOptions = async (
  query: PromotionProductOptionsQuery,
  scope?: AdminScope,
) => {
  const { page = 1, limit = 100, search } = query;
  let { branchId } = query;
  if (scope?.type === 'branch') {
    if (branchId) assertBranchAccess(scope, branchId);
    branchId = scope.branchId;
  }
  if (branchId) await assertBranchExists(branchId);

  const where: Record<string, unknown> = {};
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const { rows, count } = await Product.findAndCountAll({
    where,
    attributes: PROMOTION_PRODUCT_OPTION_ATTRIBUTES,
    include: [
      {
        model: Category,
        as: 'category',
        attributes: ['id', 'name'],
        where: { isActive: true },
        required: true,
      },
    ],
    order: [['name', 'ASC']],
    limit,
    offset: (page - 1) * limit,
    distinct: true,
  });

  const stockMap = await getPromotionStockMap(rows.map((product) => product.id), branchId);
  const data = rows.map((product) => ({
    ...product.get({ plain: true }),
    stock: stockMap.get(product.id) ?? 0,
  }));

  return buildPaginatedResponse(data, page, limit, count);
};

export const getPromotionById = async (id: string, scope?: AdminScope) => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  if (
    scope?.type === 'branch' &&
    promotion.branchId &&
    promotion.branchId !== scope.branchId
  ) {
    throw new ApiError('PROMOTION_NOT_FOUND', 'Promoción no encontrada.', 404);
  }
  return promotion.reload({
    attributes: PROMOTION_ATTRIBUTES,
    include: [ACTIVE_PRODUCTS_INCLUDE, BRANCH_INCLUDE],
  });
};

export const createPromotion = async (input: CreatePromotionInput) => {
  const { productIds, ...fields } = input;
  if (fields.branchId) await assertBranchExists(fields.branchId);
  await assertPromotionProducts(productIds, fields.type, fields.branchId);

  const promotion = await Promotion.create({
    ...fields,
    discountPercent: resolveDiscount(fields.type, fields.discountPercent),
  });
  await promotion.setProducts(productIds);
  const created = await getPromotionById(promotion.id);
  if (created && created.isActive) {
    void notifyClients({
      title: `¡Nueva Promoción! ${created.name}`,
      message: created.description || `Aprovechá un ${created.discountPercent}% de descuento en tus productos favoritos.`,
      type: 'promotion',
      link: `/catalogo?promo=${created.id}`,
      metadata: { promotionId: created.id },
    });
    broadcastPromotionChange(created.id, 'created');
  }
  return created;
};

export const updatePromotion = async (id: string, input: UpdatePromotionInput) => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  const previousImageUrl = promotion.imageUrl;

  const { productIds, ...fields } = input;
  if (typeof fields.branchId === 'string') await assertBranchExists(fields.branchId);

  const nextType = fields.type ?? (promotion.type as PromotionType);
  const nextBranchId = fields.branchId !== undefined ? fields.branchId : promotion.branchId;

  // Validar antes de persistir: si cambia la sucursal, los productos ya
  // asociados también deben tener stock en el nuevo alcance.
  if (productIds || nextType === 'combo' || nextBranchId !== promotion.branchId) {
    const idsToValidate = productIds
      ?? (await promotion.getProducts({ attributes: ['id'] })).map((product) => product.id);
    await assertPromotionProducts(idsToValidate, nextType, nextBranchId);
  }

  if (Object.keys(fields).length > 0) {
    const discountPercent =
      fields.discountPercent !== undefined ? fields.discountPercent : promotion.discountPercent;
    await promotion.update({
      ...fields,
      discountPercent: resolveDiscount(nextType, discountPercent),
    });
  }

  if (productIds) {
    await promotion.setProducts(productIds);
  }

  if (fields.imageUrl !== undefined && fields.imageUrl !== previousImageUrl) {
    await deleteImageByUrl(previousImageUrl);
  }

  const updated = await getPromotionById(id);
  broadcastPromotionChange(id, 'updated');
  return updated;
};

export const removePromotion = async (id: string): Promise<void> => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  await promotion.destroy();
  broadcastPromotionChange(id, 'deleted');
};