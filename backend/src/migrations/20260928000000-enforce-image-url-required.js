'use strict';

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Backfill por si quedó algún registro previo con null (no debería, pero por seguridad)
    await queryInterface.sequelize.query(`
      UPDATE products
      SET image_url = COALESCE(image_url, '${PLACEHOLDER_IMAGE}')
      WHERE image_url IS NULL;
    `);
    await queryInterface.sequelize.query(`
      UPDATE categories
      SET image_url = COALESCE(image_url, '${PLACEHOLDER_IMAGE}')
      WHERE image_url IS NULL;
    `);

    await queryInterface.changeColumn('products', 'image_url', {
      type: Sequelize.STRING(500),
      allowNull: false,
    });
    await queryInterface.changeColumn('categories', 'image_url', {
      type: Sequelize.STRING(500),
      allowNull: false,
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('products', 'image_url', {
      type: Sequelize.STRING(500),
      allowNull: true,
    });
    await queryInterface.changeColumn('categories', 'image_url', {
      type: Sequelize.STRING(500),
      allowNull: true,
    });
  },
};
