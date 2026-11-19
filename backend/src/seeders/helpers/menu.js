'use strict';

const crypto = require('crypto');
const { QueryTypes } = require('sequelize');

const { CATEGORIES, INGREDIENTS, PRODUCTS } = require('../constants/demoMenu');
const { PROMOTIONS } = require('../constants/demoPromotions');

const select = (sequelize, sql, replacements, transaction) =>
  sequelize.query(sql, {
    replacements,
    transaction,
    type: QueryTypes.SELECT,
  });

const run = (sequelize, sql, replacements, transaction) =>
  sequelize.query(sql, { replacements, transaction });

/**
 * Crea/actualiza categorías, ingredientes, productos y recetas.
 * No toca sucursales ni promociones: eso lo hacen applyBranchStock y
 * applyPromotions respectivamente.
 */
const applyCatalog = async (sequelize, { transaction } = {}) => {
  const categoryIds = new Map();

  for (const category of CATEGORIES) {
    const rows = await select(
      sequelize,
      `INSERT INTO categories (id, name, image_url, is_active, created_at, updated_at)
       VALUES (:id, :name, :imageUrl, true, NOW(), NOW())
       ON CONFLICT (name) DO UPDATE
         SET image_url = EXCLUDED.image_url,
             is_active = true,
             deleted_at = NULL,
             updated_at = NOW()
       RETURNING id`,
      { id: category.id, name: category.name, imageUrl: category.imageUrl },
      transaction,
    );
    categoryIds.set(category.name, rows[0].id);
  }

  const ingredientIds = new Map();

  for (const ingredient of INGREDIENTS) {
    const rows = await select(
      sequelize,
      `INSERT INTO ingredients (id, name, unit, is_active, min_stock_alert_default, created_at, updated_at)
       VALUES (:id, :name, :unit, true, 5, NOW(), NOW())
       ON CONFLICT (name) DO UPDATE
         SET unit = EXCLUDED.unit,
             is_active = true,
             min_stock_alert_default = 5,
             updated_at = NOW()
       RETURNING id`,
      { id: crypto.randomUUID(), name: ingredient.name, unit: ingredient.unit },
      transaction,
    );
    ingredientIds.set(ingredient.name, rows[0].id);
  }

  const productIds = new Map();

  for (const product of PRODUCTS) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) {
      throw new Error(`Categoría no encontrada para "${product.name}": ${product.category}`);
    }

    const existing = await select(
      sequelize,
      `SELECT id FROM products WHERE name = :name ORDER BY created_at ASC LIMIT 1`,
      { name: product.name },
      transaction,
    );

    let productId;
    if (existing.length > 0) {
      productId = existing[0].id;
      await run(
        sequelize,
        `UPDATE products
            SET category_id = :categoryId,
                description = :description,
                price = :price,
                image_url = :imageUrl,
                stock = 0,
                prep_time_minutes = :prepTimeMinutes,
                is_available = true,
                is_featured = :isFeatured,
                deleted_at = NULL,
                updated_at = NOW()
          WHERE id = :id`,
        {
          id: productId,
          categoryId,
          description: product.description,
          price: product.price,
          imageUrl: product.imageUrl,
          prepTimeMinutes: product.prepTimeMinutes,
          isFeatured: product.isFeatured,
        },
        transaction,
      );
    } else {
      productId = crypto.randomUUID();
      await run(
        sequelize,
        `INSERT INTO products
           (id, category_id, name, description, price, image_url, stock,
            prep_time_minutes, is_available, is_featured, created_at, updated_at)
         VALUES
           (:id, :categoryId, :name, :description, :price, :imageUrl, 0,
            :prepTimeMinutes, true, :isFeatured, NOW(), NOW())`,
        {
          id: productId,
          categoryId,
          name: product.name,
          description: product.description,
          price: product.price,
          imageUrl: product.imageUrl,
          prepTimeMinutes: product.prepTimeMinutes,
          isFeatured: product.isFeatured,
        },
        transaction,
      );
    }

    productIds.set(product.name, productId);

    await run(
      sequelize,
      `DELETE FROM product_ingredients WHERE product_id = :productId`,
      { productId },
      transaction,
    );

    for (const [index, entry] of product.recipe.entries()) {
      const ingredientId = ingredientIds.get(entry.ingredient);
      if (!ingredientId) {
        throw new Error(
          `Ingrediente no encontrado para "${product.name}": ${entry.ingredient}`,
        );
      }

      await run(
        sequelize,
        `INSERT INTO product_ingredients
           (id, product_id, ingredient_id, quantity, sort_order, created_at, updated_at)
         VALUES (:id, :productId, :ingredientId, :quantity, :sortOrder, NOW(), NOW())`,
        {
          id: crypto.randomUUID(),
          productId,
          ingredientId,
          quantity: entry.quantity,
          sortOrder: index,
        },
        transaction,
      );
    }

    await run(
      sequelize,
      `DELETE FROM product_options WHERE product_id = :productId`,
      { productId },
      transaction,
    );

    if (Array.isArray(product.options)) {
      for (const [optIndex, opt] of product.options.entries()) {
        const ingredientId = opt.ingredient
          ? ingredientIds.get(opt.ingredient)
          : null;
        if (opt.ingredient && !ingredientId) {
          throw new Error(
            `Ingrediente no encontrado para opción "${opt.name}" de "${product.name}": ${opt.ingredient}`,
          );
        }

        await run(
          sequelize,
          `INSERT INTO product_options
             (id, product_id, type, name, price_delta, is_available, sort_order, ingredient_id, quantity_delta, created_at, updated_at)
           VALUES
             (:id, :productId, :type, :name, :priceDelta, true, :sortOrder, :ingredientId, :quantityDelta, NOW(), NOW())`,
          {
            id: crypto.randomUUID(),
            productId,
            type: opt.type,
            name: opt.name,
            priceDelta: opt.priceDelta ?? 0,
            sortOrder: opt.sortOrder ?? optIndex,
            ingredientId: ingredientId ?? null,
            quantityDelta: opt.quantityDelta ?? 0,
          },
          transaction,
        );
      }
    }
  }

  return { categoryIds, ingredientIds, productIds };
};

/**
 * Crea/actualiza las filas de stock de productos e ingredientes para cada
 * sucursal activa con los valores del menú demo.
 *
 * Sólo lo usan los scripts manuales (`menu:create`): es un refresco explícito
 * y por eso pisa el stock existente.
 */
const applyBranchStock = async (sequelize, { transaction } = {}) => {
  const branches = await select(
    sequelize,
    `SELECT id FROM branches WHERE is_active = true AND deleted_at IS NULL ORDER BY name ASC`,
    {},
    transaction,
  );

  if (branches.length === 0) {
    throw new Error('No hay sucursales activas. Corré `npm run branches:create` primero.');
  }

  const productNames = PRODUCTS.map((product) => product.name);
  const ingredientNames = INGREDIENTS.map((ingredient) => ingredient.name);

  const products = await select(
    sequelize,
    `SELECT id, name FROM products
      WHERE deleted_at IS NULL AND name IN (:productNames)`,
    { productNames },
    transaction,
  );

  const ingredients = await select(
    sequelize,
    `SELECT id, name FROM ingredients WHERE name IN (:ingredientNames)`,
    { ingredientNames },
    transaction,
  );

  const productByName = new Map(products.map((product) => [product.name, product]));
  const ingredientByName = new Map(
    ingredients.map((ingredient) => [ingredient.name, ingredient]),
  );

  const productConflict = `DO UPDATE SET
                   is_available = true,
                   min_stock_alert = 5,
                   updated_at = NOW()`;
  const ingredientConflict = `DO UPDATE SET
                   stock = EXCLUDED.stock,
                   min_stock_alert = 5,
                   is_available = true,
                   updated_at = NOW()`;

  for (const branch of branches) {
    for (const product of PRODUCTS) {
      const row = productByName.get(product.name);
      if (!row) {
        throw new Error(`Producto no encontrado para stock de sucursal: ${product.name}`);
      }

      await run(
        sequelize,
        `INSERT INTO branch_products
           (id, branch_id, product_id, stock, min_stock_alert, is_available, created_at, updated_at)
         VALUES (:id, :branchId, :productId, 0, 5, true, NOW(), NOW())
         ON CONFLICT (branch_id, product_id) ${productConflict}`,
        {
          id: crypto.randomUUID(),
          branchId: branch.id,
          productId: row.id,
        },
        transaction,
      );
    }

    for (const ingredient of INGREDIENTS) {
      const row = ingredientByName.get(ingredient.name);
      if (!row) {
        throw new Error(
          `Ingrediente no encontrado para stock de sucursal: ${ingredient.name}`,
        );
      }

      await run(
        sequelize,
        `INSERT INTO branch_ingredients
           (id, branch_id, ingredient_id, stock, min_stock_alert, is_available, created_at, updated_at)
         VALUES (:id, :branchId, :ingredientId, :stock, 5, true, NOW(), NOW())
         ON CONFLICT (branch_id, ingredient_id) ${ingredientConflict}`,
        {
          id: crypto.randomUUID(),
          branchId: branch.id,
          ingredientId: row.id,
          stock: ingredient.stock,
        },
        transaction,
      );
    }
  }
};

/**
 * Crea/actualiza las promos demo y sus vínculos con productos.
 */
const applyPromotions = async (sequelize, { transaction } = {}) => {
  const queryInterface = sequelize.getQueryInterface();

  for (const promo of PROMOTIONS) {
    const existing = await select(
      sequelize,
      `SELECT id FROM promotions WHERE name = :name ORDER BY created_at ASC LIMIT 1`,
      { name: promo.name },
      transaction,
    );

    let promotionId;
    if (existing.length > 0) {
      promotionId = existing[0].id;
      await queryInterface.bulkUpdate(
        'promotions',
        {
          type: promo.type,
          description: promo.description,
          discount_percent: promo.discount_percent,
          valid_days: promo.valid_days,
          start_time: promo.start_time,
          end_time: promo.end_time,
          is_active: promo.is_active,
          updated_at: new Date(),
        },
        { id: promotionId },
        { transaction },
      );
    } else {
      promotionId = crypto.randomUUID();
      await queryInterface.bulkInsert(
        'promotions',
        [
          {
            id: promotionId,
            name: promo.name,
            type: promo.type,
            description: promo.description,
            discount_percent: promo.discount_percent,
            valid_days: promo.valid_days,
            start_time: promo.start_time,
            end_time: promo.end_time,
            is_active: promo.is_active,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        { transaction },
      );
    }

    await run(
      sequelize,
      `DELETE FROM promotion_products WHERE promotion_id = :promotionId`,
      { promotionId },
      transaction,
    );

    for (const productName of promo.products) {
      const product = await select(
        sequelize,
        `SELECT id FROM products
          WHERE name = :name AND deleted_at IS NULL
          ORDER BY created_at ASC LIMIT 1`,
        { name: productName },
        transaction,
      );

      if (product.length === 0) continue;

      await run(
        sequelize,
        `INSERT INTO promotion_products (id, promotion_id, product_id, created_at, updated_at)
         VALUES (:id, :promotionId, :productId, NOW(), NOW())
         ON CONFLICT (promotion_id, product_id) DO NOTHING`,
        {
          id: crypto.randomUUID(),
          promotionId,
          productId: product[0].id,
        },
        transaction,
      );
    }
  }
};

/**
 * Borra el catálogo y las ventas que lo referencian.
 * Conserva usuarios, sucursales, reclamos y configuración.
 */
const resetMenu = async (sequelize, { transaction } = {}) => {
  await run(sequelize, 'DELETE FROM order_details', {}, transaction);
  await run(sequelize, 'DELETE FROM orders', {}, transaction);
  await run(sequelize, 'DELETE FROM promotions', {}, transaction);
  await run(sequelize, 'DELETE FROM product_options', {}, transaction);
  await run(sequelize, 'DELETE FROM products', {}, transaction);
  await run(sequelize, 'DELETE FROM branch_ingredients', {}, transaction);
  await run(sequelize, 'DELETE FROM ingredients', {}, transaction);
};

module.exports = {
  applyCatalog,
  applyBranchStock,
  applyPromotions,
  resetMenu,
};
