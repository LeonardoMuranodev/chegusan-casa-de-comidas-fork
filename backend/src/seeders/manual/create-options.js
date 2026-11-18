'use strict';

const crypto = require('crypto');
const { QueryTypes } = require('sequelize');
const { PRODUCTS } = require('../constants/demoMenu');
const { applyCatalog } = require('../helpers/menu');
const { execute } = require('./runner');

/**
 * Carga o sincroniza las opciones de personalización (extras, exclusiones,
 * tamaños) para los productos del menú demo.
 *
 * Es idempotente: si los productos no existen, aplica el catálogo base.
 * Si ya existen, actualiza las opciones vinculándolas a los ingredientes.
 */
const run = async (sequelize, { transaction } = {}) => {
  const existingProducts = await sequelize.query(
    `SELECT id, name FROM products WHERE deleted_at IS NULL`,
    { type: QueryTypes.SELECT, transaction },
  );

  if (existingProducts.length === 0) {
    console.log('create-options: No hay productos en la base de datos, aplicando catálogo base...');
    await applyCatalog(sequelize, { transaction });
    console.log('create-options: Catálogo y personalizaciones creadas.');
    return;
  }

  const ingredients = await sequelize.query(
    `SELECT id, name FROM ingredients`,
    { type: QueryTypes.SELECT, transaction },
  );
  const ingredientMap = new Map(ingredients.map((i) => [i.name, i.id]));
  const productMap = new Map(existingProducts.map((p) => [p.name, p.id]));

  let insertedCount = 0;

  for (const product of PRODUCTS) {
    const productId = productMap.get(product.name);
    if (!productId || !Array.isArray(product.options) || product.options.length === 0) {
      continue;
    }

    await sequelize.query(
      `DELETE FROM product_options WHERE product_id = :productId`,
      { replacements: { productId }, transaction },
    );

    for (const [idx, opt] of product.options.entries()) {
      const ingredientId = opt.ingredient ? ingredientMap.get(opt.ingredient) || null : null;
      await sequelize.query(
        `INSERT INTO product_options
           (id, product_id, type, name, price_delta, is_available, sort_order, ingredient_id, quantity_delta, created_at, updated_at)
         VALUES
           (:id, :productId, :type, :name, :priceDelta, true, :sortOrder, :ingredientId, :quantityDelta, NOW(), NOW())`,
        {
          replacements: {
            id: crypto.randomUUID(),
            productId,
            type: opt.type,
            name: opt.name,
            priceDelta: opt.priceDelta ?? 0,
            sortOrder: opt.sortOrder ?? idx,
            ingredientId,
            quantityDelta: opt.quantityDelta ?? 0,
          },
          transaction,
        },
      );
      insertedCount++;
    }
  }

  console.log(`create-options: ${insertedCount} personalizaciones sincronizadas exitosamente.`);
};

module.exports = { run };

if (require.main === module) {
  execute('create-options', run);
}
