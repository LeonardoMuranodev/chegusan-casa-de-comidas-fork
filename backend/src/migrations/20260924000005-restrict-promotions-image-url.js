'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Saneamiento por si quedó base64 previo (aunque diagnóstico dio 0)
    await queryInterface.sequelize.query(`UPDATE promotions SET image_url = NULL WHERE image_url LIKE 'data:image%'`);
    await queryInterface.sequelize.query(`UPDATE products SET image_url = NULL WHERE image_url LIKE 'data:image%'`);
    await queryInterface.sequelize.query(`UPDATE categories SET image_url = NULL WHERE image_url LIKE 'data:image%'`);

    const table = await queryInterface.describeTable('promotions');
    if (table.image_url && table.image_url.type.toUpperCase().includes('TEXT')) {
      await queryInterface.changeColumn('promotions', 'image_url', {
        type: Sequelize.STRING(500),
        allowNull: true,
      });
    }
  },
  async down(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('promotions');
    if (table.image_url) {
      await queryInterface.changeColumn('promotions', 'image_url', {
        type: Sequelize.TEXT,
        allowNull: true,
      });
    }
  },
};
