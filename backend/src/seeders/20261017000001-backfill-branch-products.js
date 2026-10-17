'use strict';
const crypto = require('crypto');

/**
 * Backfill: para cada sucursal activa y cada producto existente,
 * crea una fila en branch_products con el stock actual del producto.
 * Idempotente: usa ON CONFLICT DO NOTHING para no duplicar filas.
 */
module.exports = {
  async up(queryInterface) {
    const branches = await queryInterface.sequelize.query(
      'SELECT id FROM branches WHERE is_active = true AND deleted_at IS NULL',
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );

    const products = await queryInterface.sequelize.query(
      'SELECT id, stock FROM products WHERE deleted_at IS NULL',
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );

    if (branches.length === 0 || products.length === 0) return;

    const rows = [];
    const now = new Date();
    for (const branch of branches) {
      for (const product of products) {
        rows.push({
          id: crypto.randomUUID(),
          branch_id: branch.id,
          product_id: product.id,
          stock: product.stock ?? 0,
          min_stock_alert: 5,
          is_available: true,
          created_at: now,
          updated_at: now,
        });
      }
    }

    // Insertar en lotes de 100 para no saturar el query
    for (let i = 0; i < rows.length; i += 100) {
      const batch = rows.slice(i, i + 100);
      await queryInterface.sequelize.query(
        `INSERT INTO branch_products (id, branch_id, product_id, stock, min_stock_alert, is_available, created_at, updated_at)
         VALUES ${batch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ')}
         ON CONFLICT (branch_id, product_id) DO NOTHING`,
        {
          replacements: batch.flatMap((r) => [
            r.id, r.branch_id, r.product_id, r.stock,
            r.min_stock_alert, r.is_available, r.created_at, r.updated_at,
          ]),
        },
      );
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('branch_products', null, {});
  },
};
