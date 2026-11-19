import { Op, col, fn } from 'sequelize';
import { Category, Product } from '../models';
import { sequelize } from '../config/database';
import { CreateCategoryInput, ListCategoriesQuery, UpdateCategoryInput } from '../schemas/category.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { deleteImageByUrl } from './imageStorage.service';

const CATEGORY_ATTRIBUTES = ['id', 'name', 'imageUrl', 'isActive', 'createdAt', 'updatedAt'];

export const listCategories = async (query: ListCategoriesQuery) => {
  const { page = 1, limit = 20, isActive, search } = query;

  const where: Record<string, unknown> = {};
  if (isActive !== undefined) where.isActive = isActive;
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const { rows, count } = await Category.findAndCountAll({
    where,
    attributes: CATEGORY_ATTRIBUTES,
    order: [['name', 'ASC']],
    limit,
    offset: (page - 1) * limit,
  });

  // Cantidad de productos disponibles por categoría (para catálogo/home).
  const counts = (await Product.findAll({
    attributes: ['categoryId', [fn('COUNT', col('id')), 'count']],
    where: { isAvailable: true },
    group: ['categoryId'],
    raw: true,
  })) as unknown as { categoryId: string; count: string }[];
  const countByCategory = new Map(
    counts.map((c) => [c.categoryId, Number(c.count)]),
  );

  const data = rows.map((row) => ({
    ...row.toJSON(),
    productCount: countByCategory.get(row.id) ?? 0,
  }));

  return buildPaginatedResponse(data, page, limit, count);
};

export const getCategoryById = async (id: string) => {
  return findOrThrow(Category, id, 'CATEGORY_NOT_FOUND', 'Categoría no encontrada.');
};

export const createCategory = async (input: CreateCategoryInput) => {
  const existing = await Category.findOne({ where: { name: input.name }, attributes: ['id'], paranoid: false });
  if (existing) throw new ApiError('CATEGORY_NAME_EXISTS', 'Ya existe una categoría con ese nombre.', 409);

  const category = await Category.create({
    name: input.name,
    imageUrl: input.imageUrl,
    isActive: input.isActive ?? true,
  });

  return getCategoryById(category.id);
};

export const updateCategory = async (id: string, input: UpdateCategoryInput) => {
  const category = await findOrThrow(Category, id, 'CATEGORY_NOT_FOUND', 'Categoría no encontrada.');
  const previousImageUrl = category.imageUrl;

  if (input.name && input.name !== category.name) {
    const dup = await Category.findOne({ where: { name: input.name }, attributes: ['id'], paranoid: false });
    if (dup) throw new ApiError('CATEGORY_NAME_EXISTS', 'Ya existe una categoría con ese nombre.', 409);
  }

  await category.update({
    ...(input.name !== undefined && { name: input.name }),
    ...(input.imageUrl !== undefined && { imageUrl: input.imageUrl }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
  });

  if (input.imageUrl !== undefined && input.imageUrl !== previousImageUrl) {
    await deleteImageByUrl(previousImageUrl);
  }

  return getCategoryById(id);
};

export const removeCategory = async (id: string): Promise<void> => {
  const category = await findOrThrow(Category, id, 'CATEGORY_NOT_FOUND', 'Categoría no encontrada.');

  await sequelize.transaction(async (transaction) => {
    await category.destroy({ transaction });
    await Product.update({ isAvailable: false }, { where: { categoryId: id }, transaction });
  });
};

export const setCategoryActive = async (id: string, isActive: boolean) => {
  const category = await findOrThrow(Category, id, 'CATEGORY_NOT_FOUND', 'Categoría no encontrada.');
  await sequelize.transaction(async (transaction) => {
    await category.update({ isActive }, { transaction });
    await Product.update({ isAvailable: isActive }, { where: { categoryId: id }, transaction });
  });
  return getCategoryById(id);
};

export const restoreCategory = async (id: string) => {
  const category = await Category.findOne({ where: { id }, paranoid: false });
  if (!category) {
    throw new ApiError('CATEGORY_NOT_FOUND', 'Categoría no encontrada.', 404);
  }
  await category.restore();
  await Product.update({ isAvailable: true }, { where: { categoryId: id } });
  return getCategoryById(id);
};
