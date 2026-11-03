import { Op } from 'sequelize';
import {
  Branch,
  BranchIngredient,
  Ingredient,
  Product,
  ProductIngredient,
} from '../models';
import {
  CreateIngredientInput,
  IngredientQuery,
  UpdateIngredientInput,
} from '../schemas/ingredient.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { broadcastStockUpdate } from '../socket';
import { getProductIdsByIngredient } from './availability.service';

const BRANCH_STOCK_INCLUDE = {
  model: BranchIngredient,
  as: 'branchStocks',
  attributes: ['id', 'branchId', 'stock', 'minStockAlert', 'isAvailable'],
  include: [
    {
      model: Branch,
      as: 'branch',
      attributes: ['id', 'name'],
      required: false,
    },
  ],
};

const assertNameAvailable = async (name: string, ignoreId?: string): Promise<void> => {
  const existing = await Ingredient.findOne({
    where: { name: { [Op.iLike]: name } },
    attributes: ['id'],
  });
  if (existing && existing.id !== ignoreId) {
    throw new ApiError('INGREDIENT_NAME_EXISTS', 'Ya existe un ingrediente con ese nombre.', 409);
  }
};

const resolveBranches = async (branchIds?: string[]): Promise<string[]> => {
  if (!branchIds) {
    const branches = await Branch.findAll({ attributes: ['id'] });
    return branches.map((branch) => branch.id);
  }
  const unique = [...new Set(branchIds)];
  const found = await Branch.findAll({
    where: { id: { [Op.in]: unique } },
    attributes: ['id'],
  });
  if (found.length !== unique.length) {
    throw new ApiError('BRANCH_NOT_FOUND', 'Alguna de las sucursales no existe.', 400);
  }
  return unique;
};

export const listIngredients = async (query: IngredientQuery) => {
  const { page, limit, search, isActive } = query;

  const where: Record<string | symbol, unknown> = {};
  if (search) where.name = { [Op.iLike]: `%${search}%` };
  if (isActive !== undefined) where.isActive = isActive === 'true';

  const { rows, count } = await Ingredient.findAndCountAll({
    where,
    include: [BRANCH_STOCK_INCLUDE],
    order: [['name', 'ASC']],
    limit,
    offset: (page - 1) * limit,
    distinct: true,
  });

  return buildPaginatedResponse(rows, page, limit, count);
};

export const getIngredientById = async (id: string) => {
  const ingredient = await findOrThrow(
    Ingredient,
    id,
    'INGREDIENT_NOT_FOUND',
    'Ingrediente no encontrado.',
  );
  return ingredient.reload({ include: [BRANCH_STOCK_INCLUDE] });
};

/**
 * Productos cuya receta usa el ingrediente. Se usa para avisar en el modal de
 * desactivación y para la cascada de desactivación.
 */
export const listProductsUsingIngredient = async (id: string) => {
  const rows = await ProductIngredient.findAll({
    where: { ingredientId: id },
    attributes: ['productId'],
    include: [
      {
        model: Product,
        as: 'product',
        attributes: ['id', 'name', 'isAvailable'],
        required: true,
      },
    ],
  });

  const map = new Map<string, { id: string; name: string }>();
  for (const row of rows) {
    const product = (row as unknown as { product?: { id: string; name: string } }).product;
    if (product) map.set(product.id, { id: product.id, name: product.name });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
};

export const createIngredient = async (input: CreateIngredientInput) => {
  await assertNameAvailable(input.name);

  const ingredient = await Ingredient.create({
    name: input.name,
    unit: input.unit,
    isActive: input.isActive,
    minStockAlertDefault: input.minStockAlertDefault,
  });

  const branchIds = await resolveBranches(input.branchIds);
  if (branchIds.length > 0) {
    await BranchIngredient.bulkCreate(
      branchIds.map((branchId) => ({
        branchId,
        ingredientId: ingredient.id,
        stock: 0,
        minStockAlert: ingredient.minStockAlertDefault,
        isAvailable: true,
      })),
      { ignoreDuplicates: true },
    );
  }

  return getIngredientById(ingredient.id);
};

export const updateIngredient = async (id: string, input: UpdateIngredientInput) => {
  const ingredient = await findOrThrow(
    Ingredient,
    id,
    'INGREDIENT_NOT_FOUND',
    'Ingrediente no encontrado.',
  );

  if (input.name && input.name.toLowerCase() !== ingredient.name.toLowerCase()) {
    await assertNameAvailable(input.name, id);
  }

  if (input.unit && input.unit !== ingredient.unit) {
    const used = await ProductIngredient.count({ where: { ingredientId: id } });
    if (used > 0) {
      throw new ApiError(
        'INGREDIENT_UNIT_IN_USE',
        'No se puede cambiar la unidad de un ingrediente que ya está en recetas.',
        400,
      );
    }
  }

  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.unit !== undefined) updates.unit = input.unit;
  if (input.isActive !== undefined) updates.isActive = input.isActive;
  if (input.minStockAlertDefault !== undefined) {
    updates.minStockAlertDefault = input.minStockAlertDefault;
  }

  if (Object.keys(updates).length > 0) {
    await ingredient.update(updates);
  }

  if (input.branchIds) {
    const branchIds = await resolveBranches(input.branchIds);
    const existing = await BranchIngredient.findAll({
      where: { ingredientId: id },
      attributes: ['id', 'branchId'],
    });
    const existingByBranch = new Map(existing.map((row) => [row.branchId, row]));

    const toCreate = branchIds.filter((branchId) => !existingByBranch.has(branchId));
    if (toCreate.length > 0) {
      await BranchIngredient.bulkCreate(
        toCreate.map((branchId) => ({
          branchId,
          ingredientId: id,
          stock: 0,
          minStockAlert: ingredient.minStockAlertDefault,
          isAvailable: true,
        })),
        { ignoreDuplicates: true },
      );
    }

    const toEnable = branchIds.filter((branchId) => existingByBranch.has(branchId));
    if (toEnable.length > 0) {
      await BranchIngredient.update(
        { isAvailable: true },
        { where: { ingredientId: id, branchId: { [Op.in]: toEnable } } },
      );
    }

    const toDisable = existing
      .map((row) => row.branchId)
      .filter((branchId) => !branchIds.includes(branchId));
    if (toDisable.length > 0) {
      await BranchIngredient.update(
        { isAvailable: false },
        { where: { ingredientId: id, branchId: { [Op.in]: toDisable } } },
      );
    }

    const productIds = await getProductIdsByIngredient(id);
    for (const branchId of [...branchIds, ...toDisable]) {
      broadcastStockUpdate({
        productIds,
        branchId,
        reason: 'ingredient_branch_update',
      });
    }
  }

  // Desactivar un ingrediente es global: lo pausa en todas las sucursales y
  // desactiva los productos cuya receta lo usa.
  if (input.isActive === false) {
    const productIds = await getProductIdsByIngredient(id);

    await BranchIngredient.update(
      { isAvailable: false },
      { where: { ingredientId: id } },
    );

    if (productIds.length > 0) {
      await Product.update(
        { isAvailable: false },
        { where: { id: { [Op.in]: productIds } } },
      );
    }

    broadcastStockUpdate({
      productIds,
      reason: 'ingredient_branch_update',
    });
  }

  return getIngredientById(id);
};

export const removeIngredient = async (id: string) => {
  const ingredient = await findOrThrow(
    Ingredient,
    id,
    'INGREDIENT_NOT_FOUND',
    'Ingrediente no encontrado.',
  );

  const usedInRecipes = await ProductIngredient.count({ where: { ingredientId: id } });
  if (usedInRecipes > 0) {
    throw new ApiError(
      'INGREDIENT_IN_USE',
      `No se puede eliminar: el ingrediente está en ${usedInRecipes} receta(s). Quitalo de las recetas o desactivalo.`,
      400,
    );
  }

  await ingredient.update({ isActive: false });
  await BranchIngredient.update(
    { isAvailable: false },
    { where: { ingredientId: id } },
  );
  return ingredient;
};
