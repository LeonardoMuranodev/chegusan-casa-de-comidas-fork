'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('promotions');
    if (table.image_url) {
      await queryInterface.changeColumn('promotions', 'image_url', {
        type: Sequelize.TEXT,
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('promotions');
    if (table.image_url) {
      await queryInterface.changeColumn('promotions', 'image_url', {
        type: Sequelize.STRING(500),
        allowNull: true,
      });
    }
  },
};