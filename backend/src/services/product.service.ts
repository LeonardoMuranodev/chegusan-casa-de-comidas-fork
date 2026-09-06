import { Op } from 'sequelize';
import { Category, Product } from '../models';
import {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from '../schemas/product.schema';
import { ApiError } from '../utils/ApiError';

const PRODUCT_ATTRIBUTES = [
  'id',
  'categoryId',
  'name',
  'description',
  'price',
  'imageUrl',
  'isAvailable',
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
  const { page = 1, limit = 20, categoryId, isAvailable, search } = query;

  const where: Record<string, unknown> = {};
  if (categoryId) where.categoryId = categoryId;
  if (isAvailable !== undefined) where.isAvailable = isAvailable === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const { rows, count } = await Product.findAndCountAll({
    where,
    attributes: PRODUCT_ATTRIBUTES,
    include: [CATEGORY_INCLUDE],
    order: [['name', 'ASC']],
    limit,
    offset: (page - 1) * limit,
  });

  return {
    data: rows,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};

export const getProductById = async (id: string) => {
  const product = await Product.findByPk(id, {
    attributes: PRODUCT_ATTRIBUTES,
    include: [CATEGORY_INCLUDE],
  });
  if (!product) {
    throw new ApiError('NOT_FOUND', 'Producto no encontrado.', 404);
  }
  return product;
};

export const createProduct = async (input: CreateProductInput) => {
  await assertCategoryActive(input.categoryId);
  const product = await Product.create(input);
  return getProductById(product.id);
};

export const updateProduct = async (id: string, input: UpdateProductInput) => {
  const product = await Product.findByPk(id);
  if (!product) {
    throw new ApiError('NOT_FOUND', 'Producto no encontrado.', 404);
  }
  if (input.categoryId) {
    await assertCategoryActive(input.categoryId);
  }
  await product.update(input);
  return getProductById(id);
};

export const removeProduct = async (id: string): Promise<void> => {
  const product = await Product.findByPk(id);
  if (!product) {
    throw new ApiError('NOT_FOUND', 'Producto no encontrado.', 404);
  }
  await product.destroy();
};