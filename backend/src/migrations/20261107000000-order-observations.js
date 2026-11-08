'use strict';

/**
 * Observaciones por pedido.
 *
 * Reemplaza las observaciones por ítem: el cliente ahora deja una única nota
 * opcional para todo el pedido (máximo 250 caracteres) en lugar de una por
 * producto. La columna de `order_details` se elimina porque no hay datos
 * cargados en los entornos actuales; si en otro entorno hubiera notas
 * históricas, hay que respaldarlas antes de correr esta migración.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const orders = await queryInterface.describeTable('orders');

    if (!orders.observations) {
      await queryInterface.addColumn('orders', 'observations', {
        type: Sequelize.STRING(250),
        allowNull: true,
      });
    }

    const details = await queryInterface.describeTable('order_details');

    if (details.observations) {
      await queryInterface.removeColumn('order_details', 'observations');
    }
  },

  async down(queryInterface, Sequelize) {
    const details = await queryInterface.describeTable('order_details');

    if (!details.observations) {
      await queryInterface.addColumn('order_details', 'observations', {
        type: Sequelize.STRING(500),
        allowNull: true,
      });
    }

    const orders = await queryInterface.describeTable('orders');

    if (orders.observations) {
      await queryInterface.removeColumn('orders', 'observations');
    }
  },
};
