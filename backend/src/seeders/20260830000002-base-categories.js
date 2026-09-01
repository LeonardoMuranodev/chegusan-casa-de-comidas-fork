'use strict';

const baseCategories = [
  {
    id: 'a0000000-0000-4000-8000-000000000001',
    name: 'Hamburguesas',
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000002',
    name: 'Pizzas',
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000003',
    name: 'Empanadas',
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000004',
    name: 'Bebidas',
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000005',
    name: 'Postres',
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000006',
    name: 'Combos',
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
      `SELECT id FROM categories WHERE id IN ('${baseCategories.map((c) => c.id).join("','")}')`,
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
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('categories', { id: baseCategories.map((c) => c.id) }, {});
  },
};