'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('products');
    if (!table.prep_time_minutes) {
      await queryInterface.addColumn('products', 'prep_time_minutes', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 10,
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('products');
    if (table.prep_time_minutes) {
      await queryInterface.removeColumn('products', 'prep_time_minutes');
    }
  },
};
