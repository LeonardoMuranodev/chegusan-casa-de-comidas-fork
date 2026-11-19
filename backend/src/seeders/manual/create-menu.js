'use strict';

const { applyCatalog, applyBranchStock } = require('../helpers/menu');
const { execute } = require('./runner');

/**
 * Carga el menú demo completo: categorías, ingredientes, productos, recetas,
 * destacados y stock demo por sucursal. Las promociones van aparte
 * (`npm run promotions:create`).
 */
const run = async (sequelize, { transaction } = {}) => {
  await applyCatalog(sequelize, { transaction });
  await applyBranchStock(sequelize, { transaction });
};

module.exports = { run };

if (require.main === module) {
  execute('create-menu', run);
}
