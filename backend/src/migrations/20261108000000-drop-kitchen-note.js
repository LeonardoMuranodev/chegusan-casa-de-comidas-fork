'use strict';

/**
 * Elimina `orders.kitchen_note`.
 *
 * La nota para la cocina de dev quedó unificada en `orders.observations`:
 * misma semántica (nota libre por pedido, máximo 250 caracteres) y una sola
 * columna. Se conserva la migración que creó `kitchen_note` para no romper el
 * historial de entornos donde ya se aplicó; esta migración la limpia.
 */
module.exports = {
  async up(queryInterface) {
    const orders = await queryInterface.describeTable('orders');

    if (orders.kitchen_note) {
      await queryInterface.removeColumn('orders', 'kitchen_note');
    }
  },

  async down(queryInterface, Sequelize) {
    const orders = await queryInterface.describeTable('orders');

    if (!orders.kitchen_note) {
      await queryInterface.addColumn('orders', 'kitchen_note', {
        type: Sequelize.STRING(255),
        allowNull: true,
      });
    }
  },
};
