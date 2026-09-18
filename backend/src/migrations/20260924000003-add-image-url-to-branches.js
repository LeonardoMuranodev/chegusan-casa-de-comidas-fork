'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('branches');
    if (!table.image_url) {
      await queryInterface.addColumn('branches', 'image_url', {
        type: Sequelize.STRING(500),
        allowNull: true,
      });
    }
  },
  async down(queryInterface) {
    const table = await queryInterface.describeTable('branches');
    if (table.image_url) {
      await queryInterface.removeColumn('branches', 'image_url');
    }
  },
};
