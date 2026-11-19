import { Op } from 'sequelize';
import {
  Branch,
  BranchProduct,
  Category,
  Ingredient,
  Product,
  ProductIngredient,
  ProductOption,
  sequelize,
} from '../models';
import {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
  UpsertProductOptionsInput,
  UpsertProductRecipeInput,
} from '../schemas/product.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { deleteImageByUrl } from './imageStorage.service';
import { buildProductPromotionsMap } from './promotion.service';
import {
  getBranchAvailabilityMap,
  getGlobalMaxAvailabilityMap,
} from './availability.service';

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

const PRODUCT_OPTION_INCLUDE = {
  model: ProductOption,
  as: 'options',
  attributes: [
    'id',
    'productId',
    'type',
    'name',
    'priceDelta',
    'isAvailable',
    'sortOrder',
    'ingredientId',
    'quantityDelta',
  ],
};

const PRODUCT_RECIPE_INCLUDE = {
  model: ProductIngredient,
  as: 'recipe',
  attributes: ['id', 'productId', 'ingredientId', 'quantity', 'sortOrder'],
  include: [
    {
      model: Ingredient,
      as: 'ingredient',
      attributes: ['id', 'name', 'unit', 'isActive'],
      required: false,
    },
  ],
};

const PRODUCT_BRANCH_INCLUDE = {
  model: BranchProduct,
  as: 'branchProducts',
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

// El include no ordena filas anidadas, así que el orden de presentación
// (sortOrder, desempate por nombre) se resuelve acá, igual que en el editor admin.
const sortProductOptions = (raw: unknown): unknown => {
  if (!Array.isArray(raw)) return [];
  return [...raw].sort((a, b) => {
    const optionA = a as { sortOrder: number; name: string };
    const optionB = b as { sortOrder: number; name: string };
    return optionA.sortOrder - optionB.sortOrder || optionA.name.localeCompare(optionB.name);
  });
};

const sortRecipe = (raw: unknown): unknown => {
  if (!Array.isArray(raw)) return [];
  return [...raw].sort((a, b) => {
    const itemA = a as { sortOrder: number; ingredient?: { name: string } };
    const itemB = b as { sortOrder: number; ingredient?: { name: string } };
    return (
      itemA.sortOrder - itemB.sortOrder ||
      (itemA.ingredient?.name ?? '').localeCompare(itemB.ingredient?.name ?? '')
    );
  });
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

const resolveBranches = async (branchIds?: string[]): Promise<string[]> => {
  if (!branchIds) {
    const branches = await Branch.findAll({ attributes: ['id'] });
    return branches.map((branch) => branch.id);
  }
  const unique = [...new Set(branchIds)];
  if (unique.length === 0) {
    throw new ApiError('BRANCH_REQUIRED', 'Elegí al menos una sucursal.', 400);
  }
  const found = await Branch.findAll({
    where: { id: { [Op.in]: unique } },
    attributes: ['id'],
  });
  if (found.length !== unique.length) {
    throw new ApiError('BRANCH_NOT_FOUND', 'Alguna de las sucursales no existe.', 400);
  }
  return unique;
};

const assertRecipeIngredients = async (
  recipe: { ingredientId: string; quantity: number }[],
): Promise<void> => {
  const ids = [...new Set(recipe.map((item) => item.ingredientId))];
  const ingredients = await Ingredient.findAll({
    where: { id: { [Op.in]: ids } },
    attributes: ['id', 'name', 'isActive'],
  });
  if (ingredients.length !== ids.length) {
    throw new ApiError(
      'INGREDIENT_NOT_FOUND',
      'Alguno de los ingredientes de la receta no existe.',
      400,
    );
  }
  const inactive = ingredients.filter((ingredient) => !ingredient.isActive);
  if (inactive.length > 0) {
    throw new ApiError(
      'INGREDIENT_INACTIVE',
      `Los siguientes ingredientes están inactivos: ${inactive
        .map((ingredient) => ingredient.name)
        .join(', ')}.`,
      400,
    );
  }
};

const replaceRecipeInTransaction = async (
  productId: string,
  recipe: { ingredientId: string; quantity: number; sortOrder?: number }[],
  transaction: import('sequelize').Transaction,
) => {
  await ProductIngredient.destroy({ where: { productId }, transaction });
  if (recipe.length > 0) {
    await ProductIngredient.bulkCreate(
      recipe.map((item, index) => ({
        productId,
        ingredientId: item.ingredientId,
        quantity: item.quantity,
        sortOrder: item.sortOrder ?? index,
      })),
      { transaction },
    );
  }
};

const syncProductBranches = async (productId: string, branchIds: string[]): Promise<void> => {
  const existing = await BranchProduct.findAll({
    where: { productId },
    attributes: ['id', 'branchId'],
  });
  const existingByBranch = new Map(existing.map((row) => [row.branchId, row]));

  const toCreate = branchIds.filter((branchId) => !existingByBranch.has(branchId));
  if (toCreate.length > 0) {
    await BranchProduct.bulkCreate(
      toCreate.map((branchId) => ({
        branchId,
        productId,
        stock: 0,
        minStockAlert: 5,
        isAvailable: true,
      })),
      { ignoreDuplicates: true },
    );
  }

  if (branchIds.length > 0) {
    await BranchProduct.update(
      { isAvailable: true },
      { where: { productId, branchId: { [Op.in]: branchIds } } },
    );
  }

  const toDisable = existing
    .map((row) => row.branchId)
    .filter((branchId) => !branchIds.includes(branchId));
  if (toDisable.length > 0) {
    await BranchProduct.update(
      { isAvailable: false },
      { where: { productId, branchId: { [Op.in]: toDisable } } },
    );
  }
};

export const listProducts = async (
  query: ListProductsQuery,
  options: { onlyOpen?: boolean } = {},
) => {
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
    branchId,
  } = query;

  // Con branchId el reporte es operativo de una sucursal: validamos que exista
  // antes de calcular nada y restringimos el universo a los productos que esa
  // sucursal ofrece (branch_products). Si no, todo producto no asignado daría
  // 0 unidades y aparecería como agotado sin serlo.
  if (branchId) {
    const branch = await Branch.findByPk(branchId, { attributes: ['id'] });
    if (!branch) {
      throw new ApiError('BRANCH_NOT_FOUND', 'Sucursal no encontrada.', 404);
    }
  }

  const where: Record<string | symbol, unknown> = {};
  if (categoryId) where.categoryId = categoryId;
  if (isAvailable !== undefined) where.isAvailable = isAvailable === 'true';
  if (isFeatured !== undefined) where.isFeatured = isFeatured === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  // El stock ya no es una columna editable: se calcula desde la receta y los
  // ingredientes de cada sucursal. Filtramos y ordenamos en memoria para que
  // los filtros y el valor mostrado salgan de la misma fuente.
  let products = await Product.findAll({
    where,
    attributes: PRODUCT_ATTRIBUTES,
    include: [{ ...CATEGORY_INCLUDE, where: { isActive: true }, required: true }],
  });

  if (branchId) {
    const assigned = await BranchProduct.findAll({
      where: { branchId },
      attributes: ['productId'],
    });
    const assignedIds = new Set(assigned.map((row) => row.productId));
    products = products.filter((product) => assignedIds.has(product.id));
  }

  const productIds = products.map((product) => product.id);
  const [availability, optionRows, recipeRows] = await Promise.all([
    // El admin ve el stock real aunque las sucursales estén cerradas; el
    // catálogo público sólo considera sucursales abiertas ahora.
    branchId
      ? getBranchAvailabilityMap(branchId, productIds)
      : getGlobalMaxAvailabilityMap(productIds, options.onlyOpen ?? true),
    ProductOption.findAll({
      where: { productId: { [Op.in]: productIds } },
      attributes: ['productId'],
    }),
    ProductIngredient.findAll({
      where: { productId: { [Op.in]: productIds } },
      attributes: ['productId'],
    }),
  ]);

  const productsWithOptions = new Set(optionRows.map((option) => option.productId));
  const productsWithRecipe = new Set(recipeRows.map((item) => item.productId));

  let data = products.map((product) => {
    const plain = product.get({ plain: true }) as Record<string, unknown>;
    plain.stock = availability.get(product.id) ?? 0;
    plain.hasOptions = productsWithOptions.has(product.id);
    plain.hasRecipe = productsWithRecipe.has(product.id);
    return plain;
  });

  if (outOfStock === 'true') {
    data = data.filter((product) => (product.stock as number) === 0);
  }
  if (stockMax !== undefined) {
    data = data.filter((product) => (product.stock as number) < stockMax);
  }

  data.sort((a, b) => {
    if (sort === 'stock') {
      const diff = (a.stock as number) - (b.stock as number);
      if (diff !== 0) return order === 'asc' ? diff : -diff;
    }
    const nameDiff = String(a.name).localeCompare(String(b.name));
    return order === 'asc' ? nameDiff : -nameDiff;
  });

  const total = data.length;
  const start = (page - 1) * limit;
  const paginated = data.slice(start, start + limit);
  const promotionsMap = await buildProductPromotionsMap(new Date(), branchId);

  for (const product of paginated) {
    product.promotions = promotionsMap.get(product.id as string) ?? [];
  }

  return buildPaginatedResponse(paginated, page, limit, total);
};

export const getProductById = async (
  id: string,
  options: { onlyOpen?: boolean; branchId?: string } = {},
) => {
  const product = await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  await product.reload({
    attributes: PRODUCT_ATTRIBUTES,
    include: [
      CATEGORY_INCLUDE,
      PRODUCT_OPTION_INCLUDE,
      PRODUCT_RECIPE_INCLUDE,
      PRODUCT_BRANCH_INCLUDE,
    ],
  });

  const [promotionsMap, maxBranchStock] = await Promise.all([
    buildProductPromotionsMap(new Date(), options.branchId),
    getGlobalMaxAvailabilityMap([id], options.onlyOpen ?? true),
  ]);
  const plain = product.get({ plain: true }) as Record<string, unknown>;
  plain.stock = maxBranchStock.get(id) ?? 0;
  plain.promotions = promotionsMap.get(id) ?? [];
  plain.options = sortProductOptions(plain.options);
  plain.recipe = sortRecipe(plain.recipe);
  plain.hasRecipe = Array.isArray(plain.recipe) && plain.recipe.length > 0;

  return plain;
};

export const createProduct = async (input: CreateProductInput) => {
  await assertCategoryActive(input.categoryId);
  await assertRecipeIngredients(input.recipe);
  const branchIds = await resolveBranches(input.branchIds);

  const product = await sequelize.transaction(async (transaction) => {
    const created = await Product.create(
      {
        categoryId: input.categoryId,
        name: input.name,
        description: input.description ?? null,
        price: input.price,
        imageUrl: input.imageUrl,
        prepTimeMinutes: input.prepTimeMinutes,
        isAvailable: input.isAvailable,
        isFeatured: input.isFeatured,
        stock: 0,
      },
      { transaction },
    );

    await replaceRecipeInTransaction(created.id, input.recipe, transaction);

    if (branchIds.length > 0) {
      await BranchProduct.bulkCreate(
        branchIds.map((branchId) => ({
          branchId,
          productId: created.id,
          stock: 0,
          minStockAlert: 5,
          isAvailable: true,
        })),
        { ignoreDuplicates: true, transaction },
      );
    }

    return created;
  });

  return getProductById(product.id);
};

export const updateProduct = async (id: string, input: UpdateProductInput) => {
  const product = await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  const previousImageUrl = product.imageUrl;
  if (input.categoryId) {
    await assertCategoryActive(input.categoryId);
  }
  if (input.recipe) {
    await assertRecipeIngredients(input.recipe);
  }

  await sequelize.transaction(async (transaction) => {
    const updates: Record<string, unknown> = {};
    if (input.categoryId !== undefined) updates.categoryId = input.categoryId;
    if (input.name !== undefined) updates.name = input.name;
    if (input.description !== undefined) updates.description = input.description;
    if (input.price !== undefined) updates.price = input.price;
    if (input.imageUrl !== undefined) updates.imageUrl = input.imageUrl;
    if (input.prepTimeMinutes !== undefined) updates.prepTimeMinutes = input.prepTimeMinutes;
    if (input.isAvailable !== undefined) updates.isAvailable = input.isAvailable;
    if (input.isFeatured !== undefined) updates.isFeatured = input.isFeatured;

    if (Object.keys(updates).length > 0) {
      await product.update(updates, { transaction });
    }

    if (input.recipe) {
      await replaceRecipeInTransaction(id, input.recipe, transaction);
    }
  });

  if (input.branchIds) {
    const branchIds = await resolveBranches(input.branchIds);
    await syncProductBranches(id, branchIds);
  }

  if (input.imageUrl !== undefined && input.imageUrl !== previousImageUrl) {
    await deleteImageByUrl(previousImageUrl);
  }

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

// Reemplazo total del conjunto de opciones del producto en una transacción.
// Los pedidos viejos no se tocan: sus personalizaciones viven en
// order_detail_customizations (snapshot), no acá.
export const replaceProductOptions = async (id: string, input: UpsertProductOptionsInput) => {
  await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');

  await sequelize.transaction(async (t) => {
    await ProductOption.destroy({ where: { productId: id }, transaction: t });
    if (input.options.length > 0) {
      await ProductOption.bulkCreate(
        input.options.map((option) => ({ ...option, productId: id })),
        { transaction: t },
      );
    }
  });

  return getProductById(id);
};

// Reemplazo total de la receta. La receta es obligatoria (min 1 ingrediente).
export const replaceProductRecipe = async (id: string, input: UpsertProductRecipeInput) => {
  await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  await assertRecipeIngredients(input.recipe);

  await sequelize.transaction(async (t) => {
    await replaceRecipeInTransaction(id, input.recipe, t);
  });

  return getProductById(id);
};
