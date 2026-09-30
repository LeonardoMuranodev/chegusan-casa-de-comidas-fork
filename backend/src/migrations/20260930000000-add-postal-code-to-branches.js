'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('branches');
    if (!table.postal_code) {
      await queryInterface.addColumn('branches', 'postal_code', {
        type: Sequelize.STRING(20),
        allowNull: true,
      });
      await queryInterface.sequelize.query(`
        UPDATE branches
        SET postal_code = '0000'
        WHERE postal_code IS NULL;
      `);
      await queryInterface.changeColumn('branches', 'postal_code', {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: '0000',
      });
    }
  },
  async down(queryInterface) {
    const table = await queryInterface.describeTable('branches');
    if (table.postal_code) {
      await queryInterface.removeColumn('branches', 'postal_code');
    }
  },
};