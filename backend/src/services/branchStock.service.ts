import { isBranchOpenNow } from '../utils/schedule';
import { broadcastStockUpdate } from '../socket';
import { Op, Sequelize } from 'sequelize';
import { BranchProduct, Product, Category, Branch, BranchSchedule } from '../models';
import { BranchStockQuery, UpdateBranchStockInput } from '../schemas/branchStock.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';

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

/**
 * Lista el stock de todos los productos de una sucursal con filtros y paginación.
 * Incluye un resumen consolidado (summary) de la sucursal para métricas globales.
 */
export const listBranchStock = async (branchId: string, query: BranchStockQuery) => {
  const branch = await Branch.findByPk(branchId, { attributes: ['id'] });
  if (!branch) throw new ApiError('BRANCH_NOT_FOUND', 'Sucursal no encontrada.', 404);

  const { page, limit, categoryId, lowStock, outOfStock, optimalStock, search } = query;

  const where: Record<string | symbol, unknown> = { branchId };
  if (outOfStock === 'true') {
    where.stock = 0;
  } else if (lowStock === 'true') {
    where[Op.and] = [
      { stock: { [Op.gt]: 0 } },
      Sequelize.where(
        Sequelize.col('BranchProduct.stock'),
        '<=',
        Sequelize.col('BranchProduct.min_stock_alert'),
      ),
    ];
  } else if (optimalStock === 'true') {
    where[Op.and] = [
      Sequelize.where(
        Sequelize.col('BranchProduct.stock'),
        '>',
        Sequelize.col('BranchProduct.min_stock_alert'),
      ),
    ];
  }

  const productWhere: Record<string, unknown> = {};
  if (categoryId) productWhere.categoryId = categoryId;
  if (search) productWhere.name = { [Op.iLike]: `%${search}%` };

  const [paginatedResult, summaryCounts] = await Promise.all([
    BranchProduct.findAndCountAll({
      where,
      include: [
        {
          ...PRODUCT_INCLUDE,
          where: Object.keys(productWhere).length > 0 ? productWhere : undefined,
          required: true,
        },
      ],
      order: [
        ['stock', 'ASC'],
        [{ model: Product, as: 'product' }, 'name', 'ASC'],
      ],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    }),
    BranchProduct.findAll({
      where: { branchId },
      attributes: [
        [Sequelize.fn('COUNT', Sequelize.col('BranchProduct.id')), 'total'],
        [
          Sequelize.literal('COUNT(CASE WHEN "BranchProduct"."stock" = 0 THEN 1 END)'),
          'outOfStock',
        ],
        [
          Sequelize.literal(
            'COUNT(CASE WHEN "BranchProduct"."stock" > 0 AND "BranchProduct"."stock" <= "BranchProduct"."min_stock_alert" THEN 1 END)',
          ),
          'lowStock',
        ],
        [
          Sequelize.literal(
            'COUNT(CASE WHEN "BranchProduct"."stock" > "BranchProduct"."min_stock_alert" THEN 1 END)',
          ),
          'optimal',
        ],
      ],
      include: [
        {
          model: Product,
          as: 'product',
          attributes: [],
          required: true,
          include: [
            {
              model: Category,
              as: 'category',
              attributes: [],
              where: { isActive: true },
              required: true,
            },
          ],
        },
      ],
      raw: true,
    }),
  ]);

  const { rows, count } = paginatedResult;

  const data = rows.map((bp) => {
    const typed = bp as unknown as {
      id: string; branchId: string; productId: string;
      stock: number; minStockAlert: number; isAvailable: boolean;
      product: { id: string; name: string; imageUrl: string; isAvailable: boolean; category: { id: string; name: string } };
    };
    const level =
      typed.stock === 0 ? 'out_of_stock'
      : typed.stock <= typed.minStockAlert ? 'low_stock'
      : 'ok';

    return {
      id: typed.id,
      branchId: typed.branchId,
      productId: typed.productId,
      stock: typed.stock,
      minStockAlert: typed.minStockAlert,
      isAvailable: typed.isAvailable,
      stockLevel: level,
      product: typed.product,
    };
  });

  const rawSummary = (summaryCounts[0] as unknown as Record<string, string | number>) || {};

  return {
    ...buildPaginatedResponse(data, page, limit, count),
    summary: {
      total: Number(rawSummary.total || 0),
      optimal: Number(rawSummary.optimal || 0),
      lowStock: Number(rawSummary.lowStock || 0),
      outOfStock: Number(rawSummary.outOfStock || 0),
    },
  };
};

/**
 * Actualiza stock, umbral de alerta y/o disponibilidad de un producto en una sucursal.
 * Crea la fila si no existe (upsert).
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

  const [bp] = await BranchProduct.findOrCreate({
    where: { branchId, productId },
    defaults: {
      branchId,
      productId,
      stock: input.stock ?? 0,
      minStockAlert: input.minStockAlert ?? 5,
      isAvailable: input.isAvailable ?? true,
    },
  });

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

  const level =
    bp.stock === 0 ? 'out_of_stock'
    : bp.stock <= bp.minStockAlert ? 'low_stock'
    : 'ok';

  return {
    id: bp.id,
    branchId: bp.branchId,
    productId: bp.productId,
    stock: bp.stock,
    minStockAlert: bp.minStockAlert,
    isAvailable: bp.isAvailable,
    stockLevel: level,
  };
};

/**
 * Verifica si una sucursal tiene stock completo para los items del carrito.
 * Retorna true si puede atender el pedido, false si le falta algún ítem.
 */
export const branchHasFullStock = async (
  branchId: string,
  items: { productId: string; quantity: number }[],
): Promise<boolean> => {
  if (!items || items.length === 0) return true;

  const productIds = items.map((i) => i.productId);
  const branchProducts = await BranchProduct.findAll({
    where: { branchId, productId: productIds, isAvailable: true },
    attributes: ['productId', 'stock'],
  });

  const bpMap = new Map(branchProducts.map((bp) => [bp.productId, bp.stock]));

  for (const item of items) {
    const stock = bpMap.get(item.productId) ?? 0;
    if (stock < item.quantity) return false;
  }
  return true;
};

/**
 * Calcula el stock máximo disponible de un producto en CUALQUIER sucursal activa.
 * Se usa para el mensaje de error diferenciado (stock parcial vs agotado global).
 */
export const getGlobalMaxStock = async (
  productId: string,
  onlyOpen = true,
): Promise<number> => {
  const map = await getGlobalMaxStockMap([productId], onlyOpen);
  return map.get(productId) ?? 0;
};

/**
 * Stock de productos para el alcance de una promoción.
 * - Con branchId: stock de esa sucursal.
 * - Sin branchId: máximo entre sucursales activas, sin importar horarios.
 * Se ignora `products.is_available` (no es la fuente de stock). Sólo se
 * respeta `branch_products.is_available` para no contar stock pausado.
 * Si el producto no tiene ninguna fila en branch_products, se usa el stock
 * legacy de products para no romper datos viejos.
 */
export const getPromotionStockMap = async (
  productIds: string[],
  branchId?: string | null,
): Promise<Map<string, number>> => {
  const stockMap = new Map<string, number>();
  for (const id of productIds) stockMap.set(id, 0);
  if (productIds.length === 0) return stockMap;

  const rows = await BranchProduct.findAll({
    where: {
      productId: productIds,
      isAvailable: true,
      ...(branchId ? { branchId } : {}),
    },
    include: branchId
      ? []
      : [
          {
            model: Branch,
            as: 'branch',
            attributes: ['id', 'isActive'],
            where: { isActive: true },
            required: true,
          },
        ],
    attributes: ['productId', 'stock'],
  });

  const withBranchRows = new Set<string>();
  for (const row of rows) {
    withBranchRows.add(row.productId);
    const current = stockMap.get(row.productId) ?? 0;
    if (row.stock > current) stockMap.set(row.productId, row.stock);
  }

  // Fallback legacy únicamente para productos que nunca fueron inicializados
  // en branch_products. Si ya tiene filas pero ninguna aplica al alcance, el
  // stock real es 0.
  const withoutMatchingRows = productIds.filter((id) => !withBranchRows.has(id));
  if (withoutMatchingRows.length === 0) return stockMap;

  const anyRows = await BranchProduct.findAll({
    where: { productId: withoutMatchingRows },
    attributes: ['productId'],
    group: ['productId'],
  });
  const initialized = new Set(anyRows.map((row) => row.productId));
  const legacyIds = withoutMatchingRows.filter((id) => !initialized.has(id));
  if (legacyIds.length === 0) return stockMap;

  const legacyProducts = await Product.findAll({
    where: { id: legacyIds },
    attributes: ['id', 'stock'],
  });
  for (const product of legacyProducts) {
    stockMap.set(product.id, product.stock ?? 0);
  }

  return stockMap;
};

/**
 * Retorna, para cada productId, el máximo stock disponible en cualquier sucursal activa.
 * Si onlyOpen = true, filtra únicamente las sucursales que están abiertas en este instante.
 * Mapa productId -> maxAvailableStock.
 */
export const getGlobalMaxStockMap = async (
  productIds: string[],
  onlyOpen = true,
): Promise<Map<string, number>> => {
  const rows = await BranchProduct.findAll({
    where: { productId: productIds, isAvailable: true },
    include: [
      {
        model: Branch,
        as: 'branch',
        attributes: ['id', 'isActive'],
        where: { isActive: true },
        required: true,
        include: [
          {
            model: BranchSchedule,
            as: 'schedules',
            attributes: ['dayOfWeek', 'openingTime', 'closingTime'],
          },
        ],
      },
    ],
    attributes: ['productId', 'stock'],
    order: [['stock', 'DESC']],
  });

  const maxMap = new Map<string, number>();
  for (const id of productIds) {
    maxMap.set(id, 0);
  }
  for (const row of rows) {
    const branch = (row as any).branch;
    if (onlyOpen && !isBranchOpenNow(branch?.schedules)) {
      continue;
    }
    const current = maxMap.get(row.productId) ?? 0;
    if (row.stock > current) maxMap.set(row.productId, row.stock);
  }
  return maxMap;
};

/**
 * Lista el stock global de todos los productos (máximo a través de sucursales abiertas).
 * Usado por el catálogo para mostrar badge "Agotado" si stock === 0 en TODAS las sucursales abiertas.
 */
export const getProductsGlobalStockStatus = async (
  productIds: string[],
  onlyOpen = true,
): Promise<Map<string, { maxStock: number; isGloballyAvailable: boolean }>> => {
  const maxMap = await getGlobalMaxStockMap(productIds, onlyOpen);
  const result = new Map<string, { maxStock: number; isGloballyAvailable: boolean }>();
  for (const productId of productIds) {
    const maxStock = maxMap.get(productId) ?? 0;
    result.set(productId, { maxStock, isGloballyAvailable: maxStock > 0 });
  }
  return result;
};
