'use strict';

const { QueryTypes } = require('sequelize');

const { PROMOTIONS } = require('../constants/demoPromotions');
const { applyPromotions } = require('../helpers/menu');
const { execute } = require('./runner');

const assertProductsExist = async (sequelize, transaction) => {
  const names = [...new Set(PROMOTIONS.flatMap((promotion) => promotion.products))];

  const rows = await sequelize.query(
    `SELECT name FROM products WHERE deleted_at IS NULL AND name IN (:names)`,
    { replacements: { names }, type: QueryTypes.SELECT, transaction },
  );
  const found = new Set(rows.map((row) => row.name));
  const missing = names.filter((name) => !found.has(name));

  if (missing.length > 0) {
    throw new Error(
      `Faltan productos del menú demo: ${missing.join(', ')}. Corré \`npm run menu:create\` primero.`,
    );
  }
};

/**
 * Crea/actualiza las promociones demo y sus vínculos con productos.
 * Requiere que el menú demo ya exista.
 */
const run = async (sequelize, { transaction } = {}) => {
  await assertProductsExist(sequelize, transaction);
  await applyPromotions(sequelize, { transaction });
};

module.exports = { run };

if (require.main === module) {
  execute('create-promotions', run);
}
