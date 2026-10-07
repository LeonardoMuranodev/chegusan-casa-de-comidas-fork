import { Op } from 'sequelize';
import { Category, Product } from '../models';
import {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from '../schemas/product.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { buildProductPromotionsMap, PublicPromotion } from './promotion.service';

const PRODUCT_ATTRIBUTES = [
  'id',
  'categoryId',
  'name',
  'description',
  'price',
  'imageUrl',
  'stock',
  'prepTimeMinutes',
  'isAvailable',
  'isFeatured',
  'createdAt',
  'updatedAt',
];

const CATEGORY_INCLUDE = {
  model: Category,
  as: 'category',
  attributes: ['id', 'name', 'imageUrl'],
};

const assertCategoryActive = async (categoryId: string): Promise<void> => {
  const category = await Category.findByPk(categoryId, {
    attributes: ['id', 'isActive'],
  });
  if (!category) {
    throw new ApiError('CATEGORY_NOT_FOUND', 'La categoria especificada no existe.', 400);
  }
  if (!category.isActive) {
    throw new ApiError('CATEGORY_INACTIVE', 'La categoria especificada no esta activa.', 400);
  }
};

export const listProducts = async (query: ListProductsQuery) => {
  const {
    page = 1,
    limit = 20,
    categoryId,
    isAvailable,
    isFeatured,
    search,
    stockMax,
    outOfStock,
    sort = 'name',
    order = 'asc',
    deleted,
  } = query;

  const where: Record<string, unknown> = {};
  if (categoryId) where.categoryId = categoryId;
  if (isAvailable !== undefined) where.isAvailable = isAvailable === 'true';
  if (isFeatured !== undefined) where.isFeatured = isFeatured === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };
  if (outOfStock !== undefined && outOfStock === 'true') where.stock = 0;
  if (stockMax !== undefined) where.stock = { [Op.lt]: stockMax };
  if (deleted === true) where.deleted_at = { [Op.ne]: null };

  const { rows, count } = await Product.findAndCountAll({
    where,
    attributes: PRODUCT_ATTRIBUTES,
    include: [CATEGORY_INCLUDE],
    order: [[sort, order]],
    limit,
    offset: (page - 1) * limit,
    paranoid: deleted === true ? false : undefined,
  });

  const promotionsMap = await buildProductPromotionsMap();
  const data = rows.map((product) => {
    const plain = product.get({ plain: true }) as Record<string, unknown>;
    plain.promotions = promotionsMap.get(plain.id as string) ?? [];
    return plain;
  });

  return buildPaginatedResponse(data, page, limit, count);
};

export const getProductById = async (id: string) => {
  const product = await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  await product.reload({ attributes: PRODUCT_ATTRIBUTES, include: [CATEGORY_INCLUDE] });

  const promotionsMap = await buildProductPromotionsMap();
  const plain = product.get({ plain: true }) as Record<string, unknown>;
  plain.promotions = promotionsMap.get(id) ?? [];

  return plain;
};

export const createProduct = async (input: CreateProductInput) => {
  await assertCategoryActive(input.categoryId);
  const product = await Product.create(input);
  return getProductById(product.id);
};

export const updateProduct = async (id: string, input: UpdateProductInput) => {
  const product = await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  if (input.categoryId) {
    await assertCategoryActive(input.categoryId);
  }
  await product.update(input);
  return getProductById(id);
};

export const removeProduct = async (id: string): Promise<void> => {
  const product = await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  await product.destroy();
};

export const setProductAvailability = async (id: string, isAvailable: boolean) => {
  const product = await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  await product.update({ isAvailable });
  return getProductById(id);
};

export const restoreProduct = async (id: string) => {
  const product = await Product.findOne({ where: { id }, paranoid: false });
  if (!product) {
    throw new ApiError('NOT_FOUND', 'Producto no encontrado.', 404);
  }
  await product.restore();
  return getProductById(id);
};