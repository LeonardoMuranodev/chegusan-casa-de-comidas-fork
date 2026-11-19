'use strict';

/**
 * Endurece la FK `order_id` de `order_details` y `status_histories`.
 *
 * Ambas columnas se crearon en 20260830000004/5 como `allowNull: true` con un
 * TODO "cuando existan orders". A esta altura todos los flujos (createOrder,
 * transiciones de estado) escriben `orderId` siempre, así que la columna
 * nullable sólo permitía filas huérfanas sin pedido.
 *
 * Se usa SQL crudo en vez de `changeColumn`: en Postgres `changeColumn` puede
 * recrear la columna y alterar/perder la FK existente (`ON DELETE CASCADE`).
 * `SET NOT NULL` es mínimo y preserva la restricción.
 */
module.exports = {
  async up(queryInterface) {
    // Filas huérfanas: no pertenecen a ningún pedido y no se pueden mostrar,
    // auditar ni recuperar. Se eliminan antes de aplicar NOT NULL.
    await queryInterface.sequelize.query(
      'DELETE FROM order_details WHERE order_id IS NULL',
    );
    await queryInterface.sequelize.query(
      'DELETE FROM status_histories WHERE order_id IS NULL',
    );

    await queryInterface.sequelize.query(
      'ALTER TABLE order_details ALTER COLUMN order_id SET NOT NULL',
    );
    await queryInterface.sequelize.query(
      'ALTER TABLE status_histories ALTER COLUMN order_id SET NOT NULL',
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'ALTER TABLE order_details ALTER COLUMN order_id DROP NOT NULL',
    );
    await queryInterface.sequelize.query(
      'ALTER TABLE status_histories ALTER COLUMN order_id DROP NOT NULL',
    );
  },
};
