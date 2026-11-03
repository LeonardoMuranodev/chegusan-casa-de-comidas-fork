'use strict';

const { execute } = require('./runner');

/**
 * Borra todas las promociones y sus vínculos con productos. No toca el menú,
 * las sucursales ni los pedidos. Los pedidos históricos conservan su promo
 * como `NULL` (la FK de `order_promotions` es `ON DELETE SET NULL`).
 */
const run = async (sequelize, { transaction } = {}) => {
  await sequelize.query('DELETE FROM promotions', { transaction });
};

module.exports = { run };

if (require.main === module) {
  execute('delete-promotions', run, { destructive: true });
}
