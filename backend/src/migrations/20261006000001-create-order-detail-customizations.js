'use strict';

// Snapshot historico de las personalizaciones elegidas en cada linea de
// pedido. Copia nombre, tipo y precio al momento de la compra: un cambio
// posterior del producto no altera los pedidos viejos. Sin FK a
// product_options para que el admin pueda borrar opciones sin romper
// el historial (option_id queda como referencia nullable).
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('order_detail_customizations');
    if (table.id) return;

    await queryInterface.createTable('order_detail_customizations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      order_detail_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'order_details',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      option_id: {
        type: Sequelize.UUID,
        allowNull: true,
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

    await queryInterface.addIndex('order_detail_customizations', ['order_detail_id']);
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('order_detail_customizations');
    if (table.id) {
      await queryInterface.dropTable('order_detail_customizations');
    }
  },
};
