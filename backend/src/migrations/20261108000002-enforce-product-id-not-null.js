'use strict';

/**
 * Endurece la FK `product_id` de `order_details`.
 *
 * La columna se creó en 20260830000004 como `allowNull: true` junto con
 * `order_id`. No hay caso de negocio para una línea de pedido sin producto:
 * `Product` es `paranoid` (el borrado es lógico y la fila/PK se conserva) y la
 * FK es `onDelete: RESTRICT`. Además los reportes hacen INNER JOIN con
 * `products`, así que una línea con `product_id` NULL desaparecería de las
 * métricas sin dejar rastro.
 *
 * Sin ventas reales todavía: las filas con `product_id` NULL son datos de
 * prueba, se eliminan antes de aplicar NOT NULL. Si algún día se aplicara a una
 * BD con ventas reales, revisar esas filas a mano primero.
 *
 * SQL crudo para no recrear la columna ni perder la FK existente.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      'DELETE FROM order_details WHERE product_id IS NULL',
    );
    await queryInterface.sequelize.query(
      'ALTER TABLE order_details ALTER COLUMN product_id SET NOT NULL',
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'ALTER TABLE order_details ALTER COLUMN product_id DROP NOT NULL',
    );
  },
};
