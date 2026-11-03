'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const { Sequelize, QueryTypes } = require('sequelize');
const { resetMenu } = require('../helpers/menu');

const counts = async (sequelize) => {
  const [row] = await sequelize.query(
    `SELECT
       (SELECT count(*)::int FROM products WHERE deleted_at IS NULL) AS products,
       (SELECT count(*)::int FROM ingredients) AS ingredients,
       (SELECT count(*)::int FROM branch_products) AS branch_products,
       (SELECT count(*)::int FROM branch_ingredients) AS branch_ingredients,
       (SELECT count(*)::int FROM orders) AS orders,
       (SELECT count(*)::int FROM promotions) AS promotions`,
    { type: QueryTypes.SELECT },
  );
  return row;
};

const main = async () => {
  if (process.env.NODE_ENV === 'test' && !process.argv.includes('--force')) {
    console.error(
      'NODE_ENV=test: reset abortado. Usá --force si realmente querés borrar la DB de tests.',
    );
    process.exit(1);
  }

  const databaseUrl =
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/app_pizza';
  const sequelize = new Sequelize(databaseUrl, {
    dialect: 'postgres',
    logging: false,
  });

  try {
    console.log('reset-menu — antes:', await counts(sequelize));

    await sequelize.transaction(async (transaction) => {
      await resetMenu(sequelize, { transaction });
    });

    console.log('reset-menu — después:', await counts(sequelize));
    console.log('reset-menu: listo. Ahora corré `npm run menu:update`.');
  } catch (error) {
    console.error('reset-menu: error:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

main();
