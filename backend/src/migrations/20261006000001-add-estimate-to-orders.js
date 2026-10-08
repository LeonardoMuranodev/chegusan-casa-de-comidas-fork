'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('orders');
    if (!table.estimated_prep_min) {
      await queryInterface.addColumn('orders', 'estimated_prep_min', {
        type: Sequelize.INTEGER,
        allowNull: true,
      });
    }
    if (!table.estimated_trip_min) {
      await queryInterface.addColumn('orders', 'estimated_trip_min', {
        type: Sequelize.INTEGER,
        allowNull: true,
      });
    }
    if (!table.estimated_delivery_at) {
      await queryInterface.addColumn('orders', 'estimated_delivery_at', {
        type: Sequelize.DATE,
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('orders');
    if (table.estimated_delivery_at) {
      await queryInterface.removeColumn('orders', 'estimated_delivery_at');
    }
    if (table.estimated_trip_min) {
      await queryInterface.removeColumn('orders', 'estimated_trip_min');
    }
    if (table.estimated_prep_min) {
      await queryInterface.removeColumn('orders', 'estimated_prep_min');
    }
  },
};
