import { Op, col, fn } from 'sequelize';
import { Category, Product } from '../models';
import { CreateCategoryInput, ListCategoriesQuery, UpdateCategoryInput } from '../schemas/category.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';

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
  const existing = await Category.findOne({ where: { name: input.name }, attributes: ['id'] });
  if (existing) throw new ApiError('CATEGORY_NAME_EXISTS', 'Ya existe una categoría con ese nombre.', 409);

  const category = await Category.create({
    name: input.name,
    imageUrl: input.imageUrl ?? null,
    isActive: input.isActive ?? true,
  });

  return getCategoryById(category.id);
};

export const updateCategory = async (id: string, input: UpdateCategoryInput) => {
  const category = await findOrThrow(Category, id, 'CATEGORY_NOT_FOUND', 'Categoría no encontrada.');

  if (input.name && input.name !== category.name) {
    const dup = await Category.findOne({ where: { name: input.name }, attributes: ['id'] });
    if (dup) throw new ApiError('CATEGORY_NAME_EXISTS', 'Ya existe una categoría con ese nombre.', 409);
  }

  // Guard: desactivar cuando tiene productos disponibles
  if (input.isActive === false && category.isActive === true) {
    const availableCount = await Product.count({ where: { categoryId: id, isAvailable: true } });
    if (availableCount > 0) {
      throw new ApiError(
        'CATEGORY_HAS_AVAILABLE_PRODUCTS',
        'No se puede desactivar una categoría con productos disponibles.',
        409,
      );
    }
  }

  await category.update({
    ...(input.name !== undefined && { name: input.name }),
    ...(input.imageUrl !== undefined && { imageUrl: input.imageUrl }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
  });

  return getCategoryById(id);
};

export const removeCategory = async (id: string): Promise<void> => {
  const category = await findOrThrow(Category, id, 'CATEGORY_NOT_FOUND', 'Categoría no encontrada.');

  const productCount = await Product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw new ApiError('CATEGORY_HAS_PRODUCTS', 'No se puede eliminar una categoría con productos asociados.', 409);
  }

  await category.destroy();
};
