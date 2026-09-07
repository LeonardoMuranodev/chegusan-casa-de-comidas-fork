'use strict';

const CATEGORY_IMAGES = {
  Hamburguesas: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80',
  Combos: 'https://images.unsplash.com/photo-1593246049226-ded77bf90326?auto=format&fit=crop&w=500&q=80',
  'Papas & Sides': 'https://images.unsplash.com/photo-1639744091981-2f826321fae6?fm=jpg&q=60&w=500&auto=format&fit=crop',
  Papas: 'https://images.unsplash.com/photo-1639744091981-2f826321fae6?fm=jpg&q=60&w=500&auto=format&fit=crop',
  Pizzas: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&q=80',
  Empanadas: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=500&q=80',
  Bebidas: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=500&q=80',
  Postres: 'https://images.unsplash.com/photo-1636405189565-4cbc66136815?fm=jpg&q=60&w=700&auto=format&fit=crop',
};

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