'use strict';

const { applyPromotions } = require('./helpers/menu');
const { PROMOTIONS } = require('./constants/demoPromotions');

/**
 * Promociones demo vinculadas a los productos del menú canónico.
 * Idempotente por nombre: crea o actualiza y reemplaza los vínculos.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await applyPromotions(queryInterface.sequelize, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      'promotions',
      { name: PROMOTIONS.map((promotion) => promotion.name) },
      {},
    );
  },
};
