'use strict';

// Stock inicial variado para los 12 productos del catálogo (8-20 u),
// con 2 agotados para demo del cartel "Sin stock" y la gráfica del admin.
const INITIAL_STOCK_BY_NAME = {
  'Doble Chegusan': 8,
  'La Criminal': 12,
  'Clásica Chegusan': 20,
  'Veggie Chegusan': 15,
  'Combo Barrio': 6,
  'Doble + Papas + Bebida': 0,
  'Papas Chegusan': 10,
  'Papas cheddar y bacon': 14,
  'Coca-Cola 500ml': 18,
  'Limonada casera': 0,
  'Brownie con helado': 16,
  'Flan casero': 9,
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('products');
    if (!table.stock) {
      await queryInterface.addColumn('products', 'stock', {
        type: Sequelize.INTEGER,
        allowNull: true,
      });

      const cases = Object.entries(INITIAL_STOCK_BY_NAME)
        .map(
          ([name, stock]) =>
            `WHEN name = '${name.replace(/'/g, "''")}' THEN ${stock}`,
        )
        .join('\n        ');
      await queryInterface.sequelize.query(`
        UPDATE products
        SET stock = CASE ${cases} ELSE 0 END
        WHERE stock IS NULL;
      `);

      await queryInterface.changeColumn('products', 'stock', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('products');
    if (table.stock) {
      await queryInterface.removeColumn('products', 'stock');
    }
  },
};