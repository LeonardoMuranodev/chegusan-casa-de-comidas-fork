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
    await queryInterface.bulkInsert('categories', rows, {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('categories', { id: baseCategories.map((c) => c.id) }, {});
  },
};