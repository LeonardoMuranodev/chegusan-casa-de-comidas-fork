'use strict';

const CATEGORY_IMAGES = require('./constants/categoryImages');

const baseCategories = [
  {
    id: 'a0000000-0000-4000-8000-000000000001',
    name: 'Hamburguesas',
    image_url: CATEGORY_IMAGES.Hamburguesas,
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000002',
    name: 'Pizzas',
    image_url: CATEGORY_IMAGES.Pizzas,
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000003',
    name: 'Empanadas',
    image_url: CATEGORY_IMAGES.Empanadas,
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000004',
    name: 'Bebidas',
    image_url: CATEGORY_IMAGES.Bebidas,
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000005',
    name: 'Postres',
    image_url: CATEGORY_IMAGES.Postres,
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000006',
    name: 'Combos',
    image_url: CATEGORY_IMAGES.Combos,
    is_active: true,
  },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const rows = baseCategories.map((category) => ({
      ...category,
      created_at: now,
      updated_at: now,
    }));
    const existing = await queryInterface.sequelize.query(
      `SELECT id, image_url FROM categories WHERE id IN ('${baseCategories.map((c) => c.id).join("','")}')`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    if (existing.length === 0) {
      await queryInterface.bulkInsert('categories', rows, {});
    } else {
      const existingIds = new Set(existing.map((r) => r.id));
      const missing = rows.filter((r) => !existingIds.has(r.id));
      if (missing.length > 0) {
        await queryInterface.bulkInsert('categories', missing, {});
      }
      // backfill image_url for existing rows created before migration
      for (const row of rows) {
        const found = existing.find((r) => r.id === row.id);
        if (found && !found.image_url && row.image_url) {
          await queryInterface.sequelize.query(
            `UPDATE categories SET image_url = :image_url, updated_at = NOW() WHERE id = :id`,
            { replacements: { image_url: row.image_url, id: row.id } },
          );
        }
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('categories', { id: baseCategories.map((c) => c.id) }, {});
  },
};