'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = ['usuarios', 'products', 'categories', 'branches'];
    for (const table of tables) {
      const current = await queryInterface.describeTable(table);
      if (!current.deleted_at) {
        await queryInterface.addColumn(table, 'deleted_at', {
          type: Sequelize.DATE,
          allowNull: true,
        });
      }
    }
  },
  async down(queryInterface) {
    const tables = ['usuarios', 'products', 'categories', 'branches'];
    for (const table of tables) {
      const current = await queryInterface.describeTable(table);
      if (current.deleted_at) {
        await queryInterface.removeColumn(table, 'deleted_at');
      }
    }
  },
};