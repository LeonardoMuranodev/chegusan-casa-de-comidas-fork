'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const { Sequelize, QueryTypes } = require('sequelize');

const createSequelize = () =>
  new Sequelize(
    process.env.DATABASE_URL ||
      'postgresql://postgres:postgres@localhost:5432/app_pizza',
    { dialect: 'postgres', logging: false },
  );

const counts = async (sequelize) => {
  const [row] = await sequelize.query(
    `SELECT
       (SELECT count(*)::int FROM branches WHERE deleted_at IS NULL) AS branches,
       (SELECT count(*)::int FROM products WHERE deleted_at IS NULL) AS products,
       (SELECT count(*)::int FROM ingredients) AS ingredients,
       (SELECT count(*)::int FROM product_ingredients) AS recipes,
       (SELECT count(*)::int FROM branch_products) AS branch_products,
       (SELECT count(*)::int FROM branch_ingredients) AS branch_ingredients,
       (SELECT count(*)::int FROM orders) AS orders,
       (SELECT count(*)::int FROM promotions) AS promotions`,
    { type: QueryTypes.SELECT },
  );
  return row;
};

/**
 * Ejecuta un script manual con su propia conexión, loguea los conteos antes y
 * después, y cierra la conexión. Los scripts destructivos se niegan a correr
 * con NODE_ENV=test salvo que se pase `--force`.
 */
const execute = async (label, fn, { destructive = false } = {}) => {
  if (destructive && process.env.NODE_ENV === 'test' && !process.argv.includes('--force')) {
    console.error(
      `${label}: NODE_ENV=test, abortado. Usá --force si realmente querés tocar la DB de tests.`,
    );
    process.exit(1);
  }

  const sequelize = createSequelize();

  try {
    console.log(`${label} — antes:`, await counts(sequelize));

    await sequelize.transaction(async (transaction) => {
      await fn(sequelize, { transaction });
    });

    console.log(`${label} — después:`, await counts(sequelize));
    console.log(`${label}: listo.`);
  } catch (error) {
    console.error(`${label}: error:`, error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

module.exports = { createSequelize, counts, execute };
