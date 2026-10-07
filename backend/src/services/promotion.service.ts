import { Op } from 'sequelize';
import { Category, Product, Promotion } from '../models';
import {
  CreatePromotionInput,
  ListPromotionsQuery,
  PROMOTION_TYPE_DISCOUNT,
  PromotionType,
  UpdatePromotionInput,
} from '../schemas/promotion.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';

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
  'createdAt',
  'updatedAt',
];

const PRODUCTS_INCLUDE = {
  model: Product,
  as: 'products',
  attributes: ['id', 'name', 'price', 'imageUrl', 'isAvailable'],
  through: { attributes: [] },
};

const LIVE_PRODUCTS_INCLUDE = {
  ...PRODUCTS_INCLUDE,
  where: { isAvailable: true },
};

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

const serializePublicPromotion = (promotion: Promotion, now: Date): PublicPromotion => ({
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
});

const fetchLivePromotions = async (now: Date): Promise<Promotion[]> => {
  const promotions = await Promotion.findAll({
    where: { isActive: true },
    attributes: PROMOTION_ATTRIBUTES,
    include: [LIVE_PRODUCTS_INCLUDE],
    order: [['name', 'ASC']],
  });
  return promotions.filter((promotion) => isPromotionLive(promotion, now));
};

export const getActivePromotions = async (now: Date = new Date()): Promise<PublicPromotion[]> => {
  const promotions = await Promotion.findAll({
    where: { isActive: true },
    attributes: PROMOTION_ATTRIBUTES,
    include: [LIVE_PRODUCTS_INCLUDE],
    order: [['name', 'ASC']],
  });
  return promotions
    .map((promotion) => serializePublicPromotion(promotion, now))
    .sort((a, b) => Number(b.isLive) - Number(a.isLive) || a.name.localeCompare(b.name));
};

export const getPublicPromotionById = async (id: string, now: Date = new Date()): Promise<PublicPromotion> => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  const reloaded = await promotion.reload({ attributes: PROMOTION_ATTRIBUTES, include: [LIVE_PRODUCTS_INCLUDE] });
  return serializePublicPromotion(reloaded, now);
};

export const buildProductPromotionsMap = async (
  now: Date = new Date(),
): Promise<Map<string, PublicPromotion[]>> => {
  const promotions = await fetchLivePromotions(now);
  const map = new Map<string, PublicPromotion[]>();
  for (const promotion of promotions) {
    const publicPromotion = serializePublicPromotion(promotion, now);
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

export const computeBestLineDiscount = (
  price: number,
  quantity: number,
  promotions: PublicPromotion[],
  isDrink: boolean,
): number => {
  let best = 0;
  for (const promotion of promotions) {
    if (promotion.type === 'happy_hour' && !isDrink) continue;
    if (promotion.type === 'two_for_one') {
      const freeUnits = Math.floor(quantity / 2);
      best = Math.max(best, freeUnits * price);
    } else {
      const percent = promotion.discountPercent ?? PROMOTION_TYPE_DISCOUNT[promotion.type] ?? 0;
      best = Math.max(best, (price * quantity * percent) / 100);
    }
  }
  return Math.round(best * 100) / 100;
};

const assertPromotionProducts = async (productIds: string[], type: string): Promise<void> => {
  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds } },
    attributes: ['id'],
  });
  if (products.length !== productIds.length) {
    throw new ApiError('PRODUCT_NOT_FOUND', 'Uno o más productos seleccionados no existen.', 400);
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

const resolveDiscount = (type: PromotionType, discountPercent: number | null | undefined): number | null =>
  PROMOTION_TYPE_DISCOUNT[type] ?? discountPercent ?? null;

export const listPromotions = async (query: ListPromotionsQuery) => {
  const { page = 1, limit = 20, isActive, search } = query;

  const where: Record<string, unknown> = {};
  if (isActive !== undefined) where.isActive = isActive === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const [rows, count] = await Promise.all([
    Promotion.findAll({
      where,
      attributes: PROMOTION_ATTRIBUTES,
      include: [PRODUCTS_INCLUDE],
      order: [['name', 'ASC']],
      limit,
      offset: (page - 1) * limit,
    }),
    Promotion.count({ where }),
  ]);

  return buildPaginatedResponse(rows, page, limit, count);
};

export const getPromotionById = async (id: string) => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  return promotion.reload({ attributes: PROMOTION_ATTRIBUTES, include: [PRODUCTS_INCLUDE] });
};

export const createPromotion = async (input: CreatePromotionInput) => {
  const { productIds, ...fields } = input;
  await assertPromotionProducts(productIds, fields.type);

  const promotion = await Promotion.create({
    ...fields,
    discountPercent: resolveDiscount(fields.type, fields.discountPercent),
  });
  await promotion.setProducts(productIds);
  return getPromotionById(promotion.id);
};

export const updatePromotion = async (id: string, input: UpdatePromotionInput) => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');

  const { productIds, ...fields } = input;
  if (Object.keys(fields).length > 0) {
    const type = fields.type ?? (promotion.type as PromotionType);
    const discountPercent =
      fields.discountPercent !== undefined ? fields.discountPercent : promotion.discountPercent;
    await promotion.update({
      ...fields,
      discountPercent: resolveDiscount(type, discountPercent),
    });
  }

  if (productIds) {
    await assertPromotionProducts(productIds, fields.type ?? promotion.type);
    await promotion.setProducts(productIds);
  }

  return getPromotionById(id);
};

export const removePromotion = async (id: string): Promise<void> => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  await promotion.destroy();
};