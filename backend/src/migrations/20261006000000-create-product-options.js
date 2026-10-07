'use strict';

// Opciones de personalizacion por producto: ingredientes adicionales,
// ingredientes eliminables, tamaños y sabores. Una fila por opción; cada
// producto define su propio conjunto (product_id).
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('product_options');
    if (table.id) return;

    await queryInterface.createTable('product_options', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'products',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      type: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      price_delta: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      is_available: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('product_options', ['product_id']);
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('product_options');
    if (table.id) {
      await queryInterface.dropTable('product_options');
    }
  },
};
