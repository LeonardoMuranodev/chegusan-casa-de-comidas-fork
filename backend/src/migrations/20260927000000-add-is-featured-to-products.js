'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('products');
    if (!table.is_featured) {
      await queryInterface.addColumn('products', 'is_featured', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('products');
    if (table.is_featured) {
      await queryInterface.removeColumn('products', 'is_featured');
    }
  },
};
