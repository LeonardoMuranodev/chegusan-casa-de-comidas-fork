'use strict';

const { applyCatalog } = require('./helpers/menu');
const { PRODUCTS } = require('./constants/demoMenu');

/**
 * Catálogo canónico: 41 ingredientes, 28 productos y sus recetas.
 *
 * Idempotente por nombre: si el producto/ingrediente ya existe lo actualiza,
 * si no lo crea. Las recetas se reemplazan completas.
 *
 * Las sucursales y su stock se completan en `backfill-branch-products.js`,
 * que corre después de `seed-branches`.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await applyCatalog(queryInterface.sequelize, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      'products',
      { name: PRODUCTS.map((product) => product.name) },
      {},
    );
  },
};
