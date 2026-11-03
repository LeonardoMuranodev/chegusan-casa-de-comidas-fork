'use strict';

const { applyBranchStock } = require('./helpers/menu');

/**
 * Adjunta el menú a cada sucursal activa:
 *  - branch_products (fila obligatoria para que el producto esté disponible),
 *  - branch_ingredients (stock real por sucursal).
 *
 * Corre después de `seed-branches`. Es idempotente: solo inserta lo que falta,
 * no pisa stock existente.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await applyBranchStock(queryInterface.sequelize, {
        transaction,
        overwrite: false,
      });
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('branch_products', null, {});
    await queryInterface.bulkDelete('branch_ingredients', null, {});
  },
};
