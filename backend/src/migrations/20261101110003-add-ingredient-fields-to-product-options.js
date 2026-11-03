'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('product_options', 'ingredient_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'ingredients', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
    await queryInterface.addColumn('product_options', 'quantity_delta', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('product_options', 'quantity_delta');
    await queryInterface.removeColumn('product_options', 'ingredient_id');
  },
};
