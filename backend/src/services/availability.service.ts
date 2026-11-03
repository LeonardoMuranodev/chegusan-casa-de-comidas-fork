import { Op } from 'sequelize';
import {
  Branch,
  BranchIngredient,
  BranchProduct,
  BranchSchedule,
  Ingredient,
  Product,
  ProductIngredient,
  ProductOption,
} from '../models';
import { isBranchOpenNow } from '../utils/schedule';

/**
 * Fuente única de verdad para la disponibilidad de un producto en una sucursal.
 *
 * Regla:
 *  - sin fila en branch_products, o `isAvailable = false`  -> 0
 *  - producto sin receta (compatibilidad transitoria)      -> stock legacy de branch_products
 *  - producto con receta                                    -> min(floor(stock_ingrediente / cantidad))
 *    (ingrediente faltante o pausado -> 0)
 */

export interface AvailabilityIngredientBreakdown {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  required: number;
  stock: number;
  availableUnits: number;
}

export interface ProductAvailabilityDetail {
  units: number;
  stockSource: 'recipe' | 'legacy';
  limitingIngredient: AvailabilityIngredientBreakdown | null;
  ingredients: AvailabilityIngredientBreakdown[];
}

interface RecipeEntry {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  quantity: number;
  sortOrder: number;
  /** El ingrediente está activo a nivel global (no sólo en la sucursal). */
  isActive: boolean;
}

interface BranchIngredientRow {
  stock: number;
  isAvailable: boolean;
  minStockAlert: number;
}

const chunk = <T>(items: T[], size = 1000): T[][] => {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
};

const unique = <T>(items: T[]): T[] => [...new Set(items)];

const loadRecipeMap = async (productIds: string[]): Promise<Map<string, RecipeEntry[]>> => {
  const map = new Map<string, RecipeEntry[]>();
  if (productIds.length === 0) return map;

  const rows = await ProductIngredient.findAll({
    where: { productId: { [Op.in]: unique(productIds) } },
    attributes: ['productId', 'ingredientId', 'quantity', 'sortOrder'],
    include: [
      {
        model: Ingredient,
        as: 'ingredient',
        attributes: ['id', 'name', 'unit', 'isActive'],
        required: true,
      },
    ],
    order: [
      ['sortOrder', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  for (const row of rows) {
    const ingredient = (
      row as unknown as { ingredient?: { id: string; name: string; unit: string; isActive: boolean } }
    ).ingredient;
    if (!ingredient) continue;
    const list = map.get(row.productId) ?? [];
    list.push({
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      unit: ingredient.unit,
      quantity: row.quantity,
      sortOrder: row.sortOrder,
      isActive: ingredient.isActive,
    });
    map.set(row.productId, list);
  }
  return map;
};

const loadBranchIngredientMap = async (
  branchIds: string[],
  ingredientIds: string[],
): Promise<Map<string, BranchIngredientRow>> => {
  const map = new Map<string, BranchIngredientRow>();
  if (branchIds.length === 0 || ingredientIds.length === 0) return map;

  const rows = await BranchIngredient.findAll({
    where: {
      branchId: { [Op.in]: unique(branchIds) },
      ingredientId: { [Op.in]: unique(ingredientIds) },
    },
    attributes: ['branchId', 'ingredientId', 'stock', 'isAvailable', 'minStockAlert'],
  });

  for (const row of rows) {
    map.set(`${row.branchId}:${row.ingredientId}`, {
      stock: row.stock,
      isAvailable: row.isAvailable,
      minStockAlert: row.minStockAlert,
    });
  }
  return map;
};

const loadBranchProductMap = async (
  branchIds: string[],
  productIds: string[],
): Promise<Map<string, { stock: number; isAvailable: boolean; minStockAlert: number }>> => {
  const map = new Map<string, { stock: number; isAvailable: boolean; minStockAlert: number }>();
  if (branchIds.length === 0 || productIds.length === 0) return map;

  const rows = await BranchProduct.findAll({
    where: {
      branchId: { [Op.in]: unique(branchIds) },
      productId: { [Op.in]: unique(productIds) },
    },
    attributes: ['branchId', 'productId', 'stock', 'isAvailable', 'minStockAlert'],
  });

  for (const row of rows) {
    map.set(`${row.branchId}:${row.productId}`, {
      stock: row.stock,
      isAvailable: row.isAvailable,
      minStockAlert: row.minStockAlert,
    });
  }
  return map;
};

const computeUnits = (
  productId: string,
  branchId: string,
  recipes: Map<string, RecipeEntry[]>,
  branchProducts: Map<string, { stock: number; isAvailable: boolean }>,
  branchIngredients: Map<string, BranchIngredientRow>,
): number => {
  const branchProduct = branchProducts.get(`${branchId}:${productId}`);
  if (!branchProduct || !branchProduct.isAvailable) return 0;

  const recipe = recipes.get(productId) ?? [];
  // Compatibilidad transitoria con productos sin receta (datos viejos/tests).
  // La API exige receta y la migración las genera: en producción no debería
  // existir ningún producto sin receta.
  if (recipe.length === 0) return Math.max(0, branchProduct.stock);

  let units = Number.POSITIVE_INFINITY;
  for (const entry of recipe) {
    // Un ingrediente inactivo a nivel global deja el producto en 0 en todas
    // las sucursales, sin necesidad de apagar productos ni filas de sucursal.
    if (!entry.isActive) return 0;
    const ingredient = branchIngredients.get(`${branchId}:${entry.ingredientId}`);
    if (!ingredient || !ingredient.isAvailable) return 0;
    units = Math.min(units, Math.floor(ingredient.stock / entry.quantity));
  }
  return Number.isFinite(units) ? Math.max(0, units) : 0;
};

/**
 * Disponibilidad de cada producto en una sucursal concreta.
 */
export const getBranchAvailabilityMap = async (
  branchId: string,
  productIds: string[],
): Promise<Map<string, number>> => {
  const result = new Map<string, number>();
  for (const id of productIds) result.set(id, 0);
  if (productIds.length === 0) return result;

  const recipes = await loadRecipeMap(productIds);
  const ingredientIds = unique(
    [...recipes.values()].flat().map((entry) => entry.ingredientId),
  );

  const [branchProducts, branchIngredients] = await Promise.all([
    loadBranchProductMap([branchId], productIds),
    loadBranchIngredientMap([branchId], ingredientIds),
  ]);

  for (const productId of productIds) {
    result.set(
      productId,
      computeUnits(productId, branchId, recipes, branchProducts, branchIngredients),
    );
  }
  return result;
};

/**
 * Detalle de disponibilidad (unidades, ingrediente limitante y receta) para la
 * página de stock del admin.
 */
export const getBranchAvailabilityDetails = async (
  branchId: string,
  productIds: string[],
): Promise<Map<string, ProductAvailabilityDetail>> => {
  const result = new Map<string, ProductAvailabilityDetail>();
  if (productIds.length === 0) return result;

  const recipes = await loadRecipeMap(productIds);
  const ingredientIds = unique(
    [...recipes.values()].flat().map((entry) => entry.ingredientId),
  );

  const [branchProducts, branchIngredients] = await Promise.all([
    loadBranchProductMap([branchId], productIds),
    loadBranchIngredientMap([branchId], ingredientIds),
  ]);

  for (const productId of productIds) {
    const recipe = recipes.get(productId) ?? [];
    const branchProduct = branchProducts.get(`${branchId}:${productId}`);
    const stockSource: 'recipe' | 'legacy' = recipe.length === 0 ? 'legacy' : 'recipe';
    const units = computeUnits(productId, branchId, recipes, branchProducts, branchIngredients);

    const ingredients: AvailabilityIngredientBreakdown[] = recipe.map((entry) => {
      const ingredient = branchIngredients.get(`${branchId}:${entry.ingredientId}`);
      const stock = ingredient?.stock ?? 0;
      const isAvailable = ingredient?.isAvailable ?? false;
      return {
        ingredientId: entry.ingredientId,
        ingredientName: entry.ingredientName,
        unit: entry.unit,
        required: entry.quantity,
        stock,
        availableUnits:
          entry.isActive && isAvailable ? Math.floor(stock / entry.quantity) : 0,
      };
    });

    const limitingIngredient =
      ingredients.length > 0
        ? ingredients.reduce((worst, current) =>
            current.availableUnits < worst.availableUnits ? current : worst,
          )
        : null;

    result.set(productId, {
      units: branchProduct ? units : 0,
      stockSource,
      limitingIngredient,
      ingredients,
    });
  }

  return result;
};

/**
 * Máximo de unidades disponibles de cada producto entre las sucursales
 * activas. Si `onlyOpen` es true, sólo considera sucursales abiertas ahora.
 */
export const getGlobalMaxAvailabilityMap = async (
  productIds: string[],
  onlyOpen = true,
): Promise<Map<string, number>> => {
  const result = new Map<string, number>();
  for (const id of productIds) result.set(id, 0);
  if (productIds.length === 0) return result;

  const branches = await Branch.findAll({
    where: { isActive: true },
    attributes: ['id'],
    include: [
      {
        model: BranchSchedule,
        as: 'schedules',
        attributes: ['dayOfWeek', 'openingTime', 'closingTime'],
      },
    ],
  });

  const eligibleBranchIds = branches
    .filter((branch) => {
      if (!onlyOpen) return true;
      const schedules = (branch as unknown as { schedules?: unknown[] }).schedules;
      return isBranchOpenNow(schedules as never);
    })
    .map((branch) => branch.id);

  if (eligibleBranchIds.length === 0) return result;

  const recipes = await loadRecipeMap(productIds);
  const ingredientIds = unique(
    [...recipes.values()].flat().map((entry) => entry.ingredientId),
  );

  const [branchProducts, branchIngredients] = await Promise.all([
    loadBranchProductMap(eligibleBranchIds, productIds),
    loadBranchIngredientMap(eligibleBranchIds, ingredientIds),
  ]);

  for (const productId of productIds) {
    let max = 0;
    for (const branchId of eligibleBranchIds) {
      const units = computeUnits(
        productId,
        branchId,
        recipes,
        branchProducts,
        branchIngredients,
      );
      if (units > max) max = units;
    }
    result.set(productId, max);
  }
  return result;
};

export const getProductAvailabilityInBranch = async (
  productId: string,
  branchId: string,
): Promise<number> => {
  const map = await getBranchAvailabilityMap(branchId, [productId]);
  return map.get(productId) ?? 0;
};

export const getBranchHasFullStock = async (
  branchId: string,
  items: { productId: string; quantity: number; optionIds?: string[] }[],
): Promise<boolean> => {
  if (!items || items.length === 0) return true;

  const requiredByProduct = new Map<string, { quantity: number; optionIds: string[] }>();
  for (const item of items) {
    const current = requiredByProduct.get(item.productId) ?? { quantity: 0, optionIds: [] };
    current.quantity += item.quantity;
    for (const optionId of item.optionIds ?? []) {
      if (!current.optionIds.includes(optionId)) current.optionIds.push(optionId);
    }
    requiredByProduct.set(item.productId, current);
  }

  const productIds = [...requiredByProduct.keys()];
  const allOptionIds = unique(
    [...requiredByProduct.values()].flatMap((item) => item.optionIds),
  );

  const [recipes, options] = await Promise.all([
    loadRecipeMap(productIds),
    allOptionIds.length > 0
      ? ProductOption.findAll({
          where: { id: { [Op.in]: allOptionIds } },
          attributes: ['id', 'productId', 'ingredientId', 'quantityDelta'],
        })
      : Promise.resolve([]),
  ]);
  const optionsById = new Map(options.map((option) => [option.id, option]));

  const optionIngredientIds = unique(
    options
      .map((option) => option.ingredientId)
      .filter((ingredientId): ingredientId is string => Boolean(ingredientId)),
  );

  const ingredientIds = unique([
    ...[...recipes.values()].flat().map((entry) => entry.ingredientId),
    ...optionIngredientIds,
  ]);

  const [branchProducts, branchIngredients, optionIngredients] = await Promise.all([
    loadBranchProductMap([branchId], productIds),
    loadBranchIngredientMap([branchId], ingredientIds),
    optionIngredientIds.length > 0
      ? Ingredient.findAll({
          where: { id: { [Op.in]: optionIngredientIds } },
          attributes: ['id', 'isActive'],
        })
      : Promise.resolve([]),
  ]);
  const optionIngredientActive = new Map(
    optionIngredients.map((ingredient) => [ingredient.id, ingredient.isActive]),
  );

  // Los productos comparten ingredientes: el requerimiento se agrega por
  // ingrediente antes de comparar contra el stock, para no validar cada
  // producto contra el stock completo (lo que sobreestima la disponibilidad).
  const requiredByIngredient = new Map<string, number>();

  for (const [productId, { quantity, optionIds }] of requiredByProduct.entries()) {
    const branchProduct = branchProducts.get(`${branchId}:${productId}`);
    if (!branchProduct || !branchProduct.isAvailable) return false;

    const recipe = recipes.get(productId) ?? [];
    if (recipe.length === 0) {
      // Compatibilidad con productos sin receta: stock legacy por producto.
      if (branchProduct.stock < quantity) return false;
      continue;
    }

    // Ingrediente inactivo a nivel global: la sucursal no puede prepararlo.
    if (recipe.some((entry) => !entry.isActive)) return false;

    // Extras/removes elegidos por el cliente. Si una opción no existe o no
    // pertenece al producto, se ignora acá: createOrder la rechaza con un
    // error específico más adelante.
    const deltaByIngredient = new Map<string, number>();
    for (const optionId of optionIds) {
      const option = optionsById.get(optionId);
      if (!option || option.productId !== productId || !option.ingredientId) continue;
      deltaByIngredient.set(
        option.ingredientId,
        (deltaByIngredient.get(option.ingredientId) ?? 0) + (option.quantityDelta ?? 0),
      );
    }

    const productConsumption = new Map<string, number>();
    for (const entry of recipe) {
      const required =
        Math.max(0, entry.quantity + (deltaByIngredient.get(entry.ingredientId) ?? 0)) *
        quantity;
      if (required > 0) productConsumption.set(entry.ingredientId, required);
    }
    for (const [ingredientId, delta] of deltaByIngredient.entries()) {
      if (delta <= 0) continue;
      if (recipe.some((entry) => entry.ingredientId === ingredientId)) continue;
      // El extra agrega un ingrediente que no está en la receta: tiene que
      // existir y estar activo para que la sucursal pueda prepararlo.
      if (optionIngredientActive.get(ingredientId) !== true) return false;
      productConsumption.set(
        ingredientId,
        (productConsumption.get(ingredientId) ?? 0) + delta * quantity,
      );
    }

    for (const [ingredientId, required] of productConsumption.entries()) {
      requiredByIngredient.set(
        ingredientId,
        (requiredByIngredient.get(ingredientId) ?? 0) + required,
      );
    }
  }

  for (const [ingredientId, required] of requiredByIngredient.entries()) {
    const ingredient = branchIngredients.get(`${branchId}:${ingredientId}`);
    if (!ingredient || !ingredient.isAvailable || ingredient.stock < required) return false;
  }

  return true;
};

/**
 * Stock para el alcance de una promoción:
 *  - con branchId: disponibilidad de esa sucursal.
 *  - sin branchId: máximo entre sucursales activas (sin importar horario).
 *
 * Se mantiene el fallback legacy para productos que nunca fueron inicializados
 * en branch_products (compatibilidad con datos viejos).
 */
export const getPromotionStockMap = async (
  productIds: string[],
  branchId?: string | null,
): Promise<Map<string, number>> => {
  const stockMap = new Map<string, number>();
  for (const id of productIds) stockMap.set(id, 0);
  if (productIds.length === 0) return stockMap;

  if (branchId) {
    const branchStock = await getBranchAvailabilityMap(branchId, productIds);
    for (const [id, units] of branchStock.entries()) stockMap.set(id, units);
    return stockMap;
  }

  const globalStock = await getGlobalMaxAvailabilityMap(productIds, false);
  for (const [id, units] of globalStock.entries()) stockMap.set(id, units);

  // Productos sin ninguna fila en branch_products: stock legacy de products.
  const rows = await BranchProduct.findAll({
    where: { productId: { [Op.in]: unique(productIds) } },
    attributes: ['productId'],
    group: ['productId'],
  });
  const initialized = new Set(rows.map((row) => row.productId));
  const legacyIds = unique(productIds).filter((id) => !initialized.has(id));
  if (legacyIds.length === 0) return stockMap;

  const legacyProducts = await Product.findAll({
    where: { id: { [Op.in]: legacyIds } },
    attributes: ['id', 'stock'],
  });
  for (const product of legacyProducts) {
    stockMap.set(product.id, product.stock ?? 0);
  }
  return stockMap;
};

/**
 * Productos que usan un ingrediente (para emitir stock:updated cuando cambia
 * el stock del ingrediente).
 */
export const getProductIdsByIngredient = async (ingredientId: string): Promise<string[]> => {
  const rows = await ProductIngredient.findAll({
    where: { ingredientId },
    attributes: ['productId'],
  });
  return unique(rows.map((row) => row.productId));
};

export const getProductIdsByIngredients = async (
  ingredientIds: string[],
): Promise<string[]> => {
  if (ingredientIds.length === 0) return [];
  const rows = await ProductIngredient.findAll({
    where: { ingredientId: { [Op.in]: unique(ingredientIds) } },
    attributes: ['productId'],
  });
  return unique(rows.map((row) => row.productId));
};

/**
 * Map de productId -> ids de ingredientes de su receta. Útil para calcular
 * consumo y para agrupar locks sin traer las filas completas.
 */
export const getRecipeMap = loadRecipeMap;

export const getBranchIngredientRows = loadBranchIngredientMap;

export const chunkIds = chunk;
