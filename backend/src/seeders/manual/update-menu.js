'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const { Sequelize, QueryTypes } = require('sequelize');
const { applyMenu } = require('../helpers/menu');

const counts = async (sequelize) => {
  const [row] = await sequelize.query(
    `SELECT
       (SELECT count(*)::int FROM products WHERE deleted_at IS NULL) AS products,
       (SELECT count(*)::int FROM ingredients) AS ingredients,
       (SELECT count(*)::int FROM product_ingredients) AS recipes,
       (SELECT count(*)::int FROM branch_products) AS branch_products,
       (SELECT count(*)::int FROM branch_ingredients) AS branch_ingredients,
       (SELECT count(*)::int FROM promotions) AS promotions`,
    { type: QueryTypes.SELECT },
  );
  return row;
};

const main = async () => {
  const databaseUrl =
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/app_pizza';
  const sequelize = new Sequelize(databaseUrl, {
    dialect: 'postgres',
    logging: false,
  });

  try {
    console.log('update-menu — antes:', await counts(sequelize));

    await sequelize.transaction(async (transaction) => {
      await applyMenu(sequelize, { transaction });
    });

    console.log('update-menu — después:', await counts(sequelize));
    console.log('update-menu: menú cargado.');
  } catch (error) {
    console.error('update-menu: error:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

main();
