'use strict';

/**
 * Marca los 3 productos destacados iniciales.
 * Idempotente por nombre: seguro para DBs nuevas y existentes.
 */
const FEATURED_NAMES = ['Doble Chegusan', 'Combo Barrio', 'Brownie con helado'];

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      `UPDATE products SET is_featured = true, updated_at = NOW() WHERE name IN (:names)`,
      {
        replacements: { names: FEATURED_NAMES },
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      `UPDATE products SET is_featured = false, updated_at = NOW() WHERE name IN (:names)`,
      {
        replacements: { names: FEATURED_NAMES },
      },
    );
  },
};
