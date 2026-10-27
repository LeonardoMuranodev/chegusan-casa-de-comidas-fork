import { Op, Sequelize } from 'sequelize';
import { Category, Product, ProductOption, Branch, BranchProduct, sequelize } from '../models';
import {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
  UpsertProductOptionsInput,
} from '../schemas/product.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { buildProductPromotionsMap, PublicPromotion } from './promotion.service';
import { getGlobalMaxStock, getGlobalMaxStockMap } from './branchStock.service';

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
  attributes: ['id', 'productId', 'type', 'name', 'priceDelta', 'isAvailable', 'sortOrder'],
};

/**
 * Stock efectivo de un producto para listados y reportes: el máximo entre las
 * sucursales activas (misma regla que `getGlobalMaxStockMap`). Si el producto
 * todavía no tiene filas en `branch_products`, cae al stock legacy de products
 * para no romper datos viejos. Se usa en el WHERE/ORDER para que los filtros de
 * stock y el valor mostrado salgan de la misma fuente.
 */
const EFFECTIVE_STOCK_EXPR = `COALESCE((
  SELECT MAX(bp.stock)
  FROM branch_products AS bp
  INNER JOIN branches AS b ON b.id = bp.branch_id
  WHERE bp.product_id = "Product"."id"
    AND bp.is_available = true
    AND b.is_active = true
    AND b.deleted_at IS NULL
), "Product"."stock")`;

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
  } = query;

  const where: Record<string | symbol, unknown> = {};
  if (categoryId) where.categoryId = categoryId;
  if (isAvailable !== undefined) where.isAvailable = isAvailable === 'true';
  if (isFeatured !== undefined) where.isFeatured = isFeatured === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  // Los filtros de stock miran el stock real por sucursal, no la columna legacy.
  const stockFilters: unknown[] = [];
  if (outOfStock !== undefined && outOfStock === 'true') {
    stockFilters.push(Sequelize.where(Sequelize.literal(EFFECTIVE_STOCK_EXPR), 0));
  }
  if (stockMax !== undefined) {
    stockFilters.push(
      Sequelize.where(Sequelize.literal(EFFECTIVE_STOCK_EXPR), { [Op.lt]: stockMax }),
    );
  }
  if (stockFilters.length > 0) where[Op.and] = stockFilters;

  const orderClause =
    sort === 'stock'
      ? [[Sequelize.literal(EFFECTIVE_STOCK_EXPR), order]]
      : [[sort, order]];

  const { rows, count } = await Product.findAndCountAll({
    where,
    attributes: PRODUCT_ATTRIBUTES,
    include: [{ ...CATEGORY_INCLUDE, where: { isActive: true }, required: true }],
    order: orderClause as never,
    limit,
    offset: (page - 1) * limit,
  });

  const productIds = rows.map((product) => product.id);
  const [promotionsMap, optionRows, globalStockMap] = await Promise.all([
    buildProductPromotionsMap(),
    ProductOption.findAll({
      where: { productId: productIds },
      attributes: ['productId'],
    }),
    getGlobalMaxStockMap(productIds),
  ]);
  const productsWithOptions = new Set(optionRows.map((option) => option.productId));
  const data = rows.map((product) => {
    const plain = product.get({ plain: true }) as Record<string, unknown>;
    const branchStock = globalStockMap.get(plain.id as string);
    if (branchStock !== undefined) {
      plain.stock = branchStock;
    }
    plain.promotions = promotionsMap.get(plain.id as string) ?? [];
    plain.hasOptions = productsWithOptions.has(plain.id as string);
    return plain;
  });

  return buildPaginatedResponse(data, page, limit, count);
};

export const getProductById = async (id: string) => {
  const product = await findOrThrow(Product, id, 'NOT_FOUND', 'Producto no encontrado.');
  await product.reload({
    attributes: PRODUCT_ATTRIBUTES,
    include: [CATEGORY_INCLUDE, PRODUCT_OPTION_INCLUDE],
  });

  const [promotionsMap, maxBranchStock] = await Promise.all([
    buildProductPromotionsMap(),
    getGlobalMaxStock(id),
  ]);
  const plain = product.get({ plain: true }) as Record<string, unknown>;
  plain.stock = maxBranchStock;
  plain.promotions = promotionsMap.get(id) ?? [];
  plain.options = sortProductOptions(plain.options);

  return plain;
};

export const createProduct = async (input: CreateProductInput) => {
  await assertCategoryActive(input.categoryId);
  const product = await Product.create(input);

  // Inicializar automáticamente en branch_products para todas las sucursales existentes
  const branches = await Branch.findAll({ attributes: ['id'] });
  if (branches.length > 0) {
    await BranchProduct.bulkCreate(
      branches.map((b) => ({
        branchId: b.id,
        productId: product.id,
        stock: 0,
        minStockAlert: 5,
        isAvailable: true,
      })),
      { ignoreDuplicates: true },
    );
  }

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