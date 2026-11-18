'use strict';

const crypto = require('crypto');
const { QueryTypes } = require('sequelize');
const { INGREDIENTS } = require('../seeders/constants/demoMenu');

const MIN_STOCK_ALERT = 5;

module.exports = {
  async up(queryInterface) {
    const branches = await queryInterface.sequelize.query(
      'SELECT id FROM branches WHERE deleted_at IS NULL ORDER BY id',
      { type: QueryTypes.SELECT },
    );

    for (const ingredient of INGREDIENTS) {
      const rows = await queryInterface.sequelize.query(
        'SELECT id FROM ingredients WHERE name = :name AND is_active = TRUE LIMIT 1',
        {
          replacements: { name: ingredient.name },
          type: QueryTypes.SELECT,
        },
      );
      if (rows.length === 0) continue;

      const ingredientId = rows[0].id;

      for (const branch of branches) {
        await queryInterface.sequelize.query(
          `INSERT INTO branch_ingredients
             (id, branch_id, ingredient_id, stock, min_stock_alert, is_available, created_at, updated_at)
           VALUES (:id, :branchId, :ingredientId, :stock, :minStockAlert, TRUE, NOW(), NOW())
           ON CONFLICT (branch_id, ingredient_id) DO UPDATE
             SET stock = EXCLUDED.stock,
                 is_available = TRUE,
                 updated_at = NOW()`,
          {
            replacements: {
              id: crypto.randomUUID(),
              branchId: branch.id,
              ingredientId,
              stock: ingredient.stock,
              minStockAlert: MIN_STOCK_ALERT,
            },
          },
        );
      }
    }
  },

  async down(queryInterface) {
    const branches = await queryInterface.sequelize.query(
      'SELECT id FROM branches WHERE deleted_at IS NULL ORDER BY id',
      { type: QueryTypes.SELECT },
    );

    for (const ingredient of INGREDIENTS) {
      const rows = await queryInterface.sequelize.query(
        'SELECT id FROM ingredients WHERE name = :name AND is_active = TRUE LIMIT 1',
        {
          replacements: { name: ingredient.name },
          type: QueryTypes.SELECT,
        },
      );
      if (rows.length === 0) continue;

      const ingredientId = rows[0].id;

      for (const branch of branches) {
        await queryInterface.sequelize.query(
          `UPDATE branch_ingredients
              SET stock = 0,
                  is_available = TRUE,
                  updated_at = NOW()
            WHERE branch_id = :branchId
              AND ingredient_id = :ingredientId`,
          {
            replacements: {
              branchId: branch.id,
              ingredientId,
            },
          },
        );
      }
    }
  },
};
