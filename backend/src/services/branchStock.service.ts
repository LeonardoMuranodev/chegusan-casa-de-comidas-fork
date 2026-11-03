import { Op } from 'sequelize';
import { broadcastStockUpdate } from '../socket';
import {
  Branch,
  BranchIngredient,
  BranchProduct,
  Category,
  Ingredient,
  Product,
  ProductIngredient,
} from '../models';
import { BranchStockQuery, UpdateBranchStockInput } from '../schemas/branchStock.schema';
import {
  BranchIngredientQuery,
  UpdateBranchIngredientInput,
} from '../schemas/branchStock.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import {
  getBranchAvailabilityDetails,
  getBranchAvailabilityMap,
  getBranchHasFullStock,
  getGlobalMaxAvailabilityMap,
  getProductIdsByIngredient,
} from './availability.service';

export { getPromotionStockMap } from './availability.service';

const PRODUCT_INCLUDE = {
  model: Product,
  as: 'product',
  attributes: ['id', 'name', 'imageUrl', 'isAvailable'],
  include: [
    {
      model: Category,
      as: 'category',
      attributes: ['id', 'name'],
      where: { isActive: true },
      required: true,
    },
  ],
};

const INGREDIENT_INCLUDE = {
  model: Ingredient,
  as: 'ingredient',
  attributes: ['id', 'name', 'unit', 'isActive'],
};

type StockLevel = 'ok' | 'low_stock' | 'out_of_stock';

const levelOf = (stock: number, minStockAlert: number): StockLevel =>
  stock === 0 ? 'out_of_stock' : stock <= minStockAlert ? 'low_stock' : 'ok';

const summarize = (levels: StockLevel[]) => ({
  total: levels.length,
  optimal: levels.filter((level) => level === 'ok').length,
  lowStock: levels.filter((level) => level === 'low_stock').length,
  outOfStock: levels.filter((level) => level === 'out_of_stock').length,
});

/**
 * Lista el stock de los productos de una sucursal. El stock que se muestra es
 * el calculado a partir de la receta + ingredientes de la sucursal.
 */
export const listBranchStock = async (branchId: string, query: BranchStockQuery) => {
  const branch = await Branch.findByPk(branchId, { attributes: ['id'] });
  if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'Sucursal no encontrada.', 404);

  const { page, limit, categoryId, lowStock, outOfStock, optimalStock, search } = query;

  const productWhere: Record<string, unknown> = {};
  if (categoryId) productWhere.categoryId = categoryId;
  if (search) productWhere.name = { [Op.iLike]: `%${search}%` };

  const rows = await BranchProduct.findAll({
    where: { branchId },
    include: [
      {
        ...PRODUCT_INCLUDE,
        where: Object.keys(productWhere).length > 0 ? productWhere : undefined,
        required: true,
      },
    ],
    order: [[{ model: Product, as: 'product' }, 'name', 'ASC']],
  });

  const productIds = rows.map((row) => row.productId);
  const details = await getBranchAvailabilityDetails(branchId, productIds);

  const items = rows.map((row) => {
    const product = (row as unknown as {
      product: {
        id: string;
        name: string;
        imageUrl: string;
        isAvailable: boolean;
        category: { id: string; name: string };
      };
    }).product;
    const detail = details.get(row.productId);
    const stock = detail?.units ?? 0;
    return {
      id: row.id,
      branchId: row.branchId,
      productId: row.productId,
      stock,
      minStockAlert: row.minStockAlert,
      isAvailable: row.isAvailable,
      stockLevel: levelOf(stock, row.minStockAlert),
      stockSource: detail?.stockSource ?? 'recipe',
      limitingIngredient: detail?.limitingIngredient ?? null,
      ingredients: detail?.ingredients ?? [],
      product,
    };
  });

  const summary = summarize(items.map((item) => item.stockLevel));

  let filtered = items;
  if (outOfStock === 'true') {
    filtered = filtered.filter((item) => item.stock === 0);
  } else if (lowStock === 'true') {
    filtered = filtered.filter((item) => item.stockLevel === 'low_stock');
  } else if (optimalStock === 'true') {
    filtered = filtered.filter((item) => item.stockLevel === 'ok');
  }

  filtered.sort(
    (a, b) => a.stock - b.stock || a.product.name.localeCompare(b.product.name),
  );

  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  return {
    ...buildPaginatedResponse(data, page, limit, filtered.length),
    summary,
  };
};

/**
 * Actualiza el umbral/disponibilidad de un producto en una sucursal.
 * El stock de un producto con receta es calculado y no se edita a mano.
 */
export const updateBranchStock = async (
  branchId: string,
  productId: string,
  input: UpdateBranchStockInput,
) => {
  const [branch, product] = await Promise.all([
    Branch.findByPk(branchId, { attributes: ['id'] }),
    Product.findByPk(productId, { attributes: ['id', 'name'] }),
  ]);
  if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'Sucursal no encontrada.', 404);
  if (!product) throw new ApiError('PRODUCT_NOT_FOUND', 'Producto no encontrado.', 404);

  const bp = await BranchProduct.findOne({ where: { branchId, productId } });
  if (!bp) {
    throw new ApiError(
      'PRODUCT_NOT_IN_BRANCH',
      'El producto no está asignado a esta sucursal. Agregalo desde la ficha del producto.',
      404,
    );
  }

  const recipeCount = await ProductIngredient.count({ where: { productId } });
  if (input.stock !== undefined && recipeCount > 0) {
    throw new ApiError(
      'PRODUCT_USES_INGREDIENTS',
      'El stock de este producto se calcula desde sus ingredientes. Editá el stock de los ingredientes en la pestaña Ingredientes.',
      400,
    );
  }

  const updates: Record<string, unknown> = {};
  if (input.stock !== undefined) updates.stock = input.stock;
  if (input.minStockAlert !== undefined) updates.minStockAlert = input.minStockAlert;
  if (input.isAvailable !== undefined) updates.isAvailable = input.isAvailable;

  if (Object.keys(updates).length > 0) {
    await bp.update(updates);
    broadcastStockUpdate({
      productIds: [productId],
      branchId,
      reason: 'stock_manual_update',
    });
  }

  const availability = await getBranchAvailabilityMap(branchId, [productId]);
  const stock = availability.get(productId) ?? 0;

  return {
    id: bp.id,
    branchId: bp.branchId,
    productId: bp.productId,
    stock,
    minStockAlert: bp.minStockAlert,
    isAvailable: bp.isAvailable,
    stockLevel: levelOf(stock, bp.minStockAlert),
  };
};

/**
 * Lista el stock de ingredientes de una sucursal (pestaña Ingredientes).
 */
export const listBranchIngredients = async (
  branchId: string,
  query: BranchIngredientQuery,
) => {
  const branch = await Branch.findByPk(branchId, { attributes: ['id'] });
  if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'Sucursal no encontrada.', 404);

  const { page, limit, lowStock, outOfStock, optimalStock, search } = query;

  const rows = await BranchIngredient.findAll({
    where: { branchId },
    include: [
      {
        ...INGREDIENT_INCLUDE,
        where: search ? { name: { [Op.iLike]: `%${search}%` } } : undefined,
        required: true,
      },
    ],
    order: [[{ model: Ingredient, as: 'ingredient' }, 'name', 'ASC']],
  });

  const items = rows.map((row) => {
    const ingredient = (row as unknown as {
      ingredient: { id: string; name: string; unit: string; isActive: boolean };
    }).ingredient;
    return {
      id: row.id,
      branchId: row.branchId,
      ingredientId: row.ingredientId,
      stock: row.stock,
      minStockAlert: row.minStockAlert,
      isAvailable: row.isAvailable,
      stockLevel: levelOf(row.stock, row.minStockAlert),
      ingredient,
    };
  });

  const summary = summarize(items.map((item) => item.stockLevel));

  let filtered = items;
  if (outOfStock === 'true') {
    filtered = filtered.filter((item) => item.stock === 0);
  } else if (lowStock === 'true') {
    filtered = filtered.filter((item) => item.stockLevel === 'low_stock');
  } else if (optimalStock === 'true') {
    filtered = filtered.filter((item) => item.stockLevel === 'ok');
  }

  filtered.sort(
    (a, b) => a.stock - b.stock || a.ingredient.name.localeCompare(b.ingredient.name),
  );

  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  return {
    ...buildPaginatedResponse(data, page, limit, filtered.length),
    summary,
  };
};

export const updateBranchIngredient = async (
  branchId: string,
  ingredientId: string,
  input: UpdateBranchIngredientInput,
) => {
  const [branch, ingredient] = await Promise.all([
    Branch.findByPk(branchId, { attributes: ['id'] }),
    Ingredient.findByPk(ingredientId, { attributes: ['id', 'name'] }),
  ]);
  if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'Sucursal no encontrada.', 404);
  if (!ingredient) throw new ApiError('INGREDIENT_NOT_FOUND', 'Ingrediente no encontrado.', 404);

  const row = await BranchIngredient.findOne({ where: { branchId, ingredientId } });
  if (!row) {
    throw new ApiError(
      'INGREDIENT_NOT_IN_BRANCH',
      'El ingrediente no está asignado a esta sucursal. Agregalo desde la ficha del ingrediente.',
      404,
    );
  }

  const updates: Record<string, unknown> = {};
  if (input.stock !== undefined) updates.stock = input.stock;
  if (input.minStockAlert !== undefined) updates.minStockAlert = input.minStockAlert;
  if (input.isAvailable !== undefined) updates.isAvailable = input.isAvailable;

  if (Object.keys(updates).length > 0) {
    await row.update(updates);
    const productIds = await getProductIdsByIngredient(ingredientId);
    broadcastStockUpdate({
      productIds,
      branchId,
      reason: 'ingredient_stock_update',
    });
  }

  return {
    id: row.id,
    branchId: row.branchId,
    ingredientId: row.ingredientId,
    stock: row.stock,
    minStockAlert: row.minStockAlert,
    isAvailable: row.isAvailable,
    stockLevel: levelOf(row.stock, row.minStockAlert),
  };
};

/**
 * Verifica si una sucursal tiene stock completo para los items del carrito.
 */
export const branchHasFullStock = async (
  branchId: string,
  items: { productId: string; quantity: number; optionIds?: string[] }[],
): Promise<boolean> => getBranchHasFullStock(branchId, items);

/**
 * Stock máximo disponible de un producto en cualquier sucursal activa.
 */
export const getGlobalMaxStock = async (
  productId: string,
  onlyOpen = true,
): Promise<number> => {
  const map = await getGlobalMaxAvailabilityMap([productId], onlyOpen);
  return map.get(productId) ?? 0;
};

/**
 * Mapa productId -> máximo stock disponible entre sucursales activas.
 * Se mantiene el nombre histórico para no tocar todos los consumidores.
 */
export const getGlobalMaxStockMap = async (
  productIds: string[],
  onlyOpen = true,
): Promise<Map<string, number>> => getGlobalMaxAvailabilityMap(productIds, onlyOpen);

export const getProductsGlobalStockStatus = async (
  productIds: string[],
  onlyOpen = true,
): Promise<Map<string, { maxStock: number; isGloballyAvailable: boolean }>> => {
  const maxMap = await getGlobalMaxAvailabilityMap(productIds, onlyOpen);
  const result = new Map<string, { maxStock: number; isGloballyAvailable: boolean }>();
  for (const productId of productIds) {
    const maxStock = maxMap.get(productId) ?? 0;
    result.set(productId, { maxStock, isGloballyAvailable: maxStock > 0 });
  }
  return result;
};
