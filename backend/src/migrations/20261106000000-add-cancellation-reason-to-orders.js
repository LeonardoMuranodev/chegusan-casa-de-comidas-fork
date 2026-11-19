'use strict';

/**
 * Motivo de cancelación de pedidos.
 *
 * La columna es NOT NULL porque toda fila de `orders` debe tener un valor:
 * los pedidos que no están cancelados usan la cadena vacía como "no aplica".
 * Cuando hay un motivo real, el CHECK exige entre 15 y 250 caracteres.
 *
 * La regla "si el pedido está cancelado, el motivo es obligatorio" no se puede
 * expresar en un CHECK porque los estados de cancelación son configurables en
 * `order_statuses`. Se valida en el servicio y en la UI. El backfill de abajo
 * deja un placeholder válido para los pedidos cancelados antes de este cambio.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('orders');

    if (!table.cancellation_reason) {
      await queryInterface.addColumn('orders', 'cancellation_reason', {
        type: Sequelize.STRING(250),
        allowNull: false,
        defaultValue: '',
      });
    }

    await queryInterface.sequelize.query(`
      UPDATE orders o
      SET cancellation_reason = 'Sin motivo registrado (pedido anterior)'
      WHERE o.cancellation_reason = ''
        AND (
          o.current_status = 'Cancelado'
          OR EXISTS (
            SELECT 1
            FROM order_statuses s
            WHERE s.name = o.current_status
              AND s.is_cancellation = true
          )
        )
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE orders
      DROP CONSTRAINT IF EXISTS orders_cancellation_reason_len_check
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE orders
      ADD CONSTRAINT orders_cancellation_reason_len_check
      CHECK (
        cancellation_reason = ''
        OR char_length(btrim(cancellation_reason)) BETWEEN 15 AND 250
      )
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE orders
      DROP CONSTRAINT IF EXISTS orders_cancellation_reason_len_check
    `);
    await queryInterface.removeColumn('orders', 'cancellation_reason');
  },
};
