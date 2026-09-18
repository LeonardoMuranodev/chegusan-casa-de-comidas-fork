import { Op } from 'sequelize';
import { Product, Promotion } from '../models';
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

const assertProductsExist = async (productIds: string[]): Promise<void> => {
  const count = await Product.count({ where: { id: { [Op.in]: productIds } } });
  if (count !== productIds.length) {
    throw new ApiError('PRODUCT_NOT_FOUND', 'Uno o más productos seleccionados no existen.', 400);
  }
};

export const createPromotion = async (input: CreatePromotionInput) => {
  const { productIds, ...fields } = input;
  await assertProductsExist(productIds);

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
    await assertProductsExist(productIds);
    await promotion.setProducts(productIds);
  }

  return getPromotionById(id);
};

export const removePromotion = async (id: string): Promise<void> => {
  const promotion = await findOrThrow(Promotion, id, 'PROMOTION_NOT_FOUND', 'Promoción no encontrada.');
  await promotion.destroy();
};