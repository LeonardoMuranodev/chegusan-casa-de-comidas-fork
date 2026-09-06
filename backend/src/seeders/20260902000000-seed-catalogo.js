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

const extraCategory = {
  id: 'a0000000-0000-4000-8000-000000000007',
  name: 'Papas & Sides',
  image_url: CATEGORY_IMAGES['Papas & Sides'],
  is_active: true,
};

const catalogoProducts = [
  {
    name: 'Doble Chegusan',
    description: 'Doble carne, cheddar y salsa - Top 1',
    price: 9900,
    image_url: 'https://images.unsplash.com/photo-1568909344668-6f14a07b56a0?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000001',
    is_available: true,
  },
  {
    name: 'La Criminal',
    description: 'Doble carne picante - Top 2',
    price: 9200,
    image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000001',
    is_available: true,
  },
  {
    name: 'Clásica Chegusan',
    description: 'Clásica',
    price: 7800,
    image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000001',
    is_available: true,
  },
  {
    name: 'Veggie Chegusan',
    description: 'Veggie',
    price: 8300,
    image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000001',
    is_available: true,
  },
  {
    name: 'Combo Barrio',
    description: '2 hamburguesas + papas - Combo',
    price: 11500,
    image_url: 'https://images.unsplash.com/photo-1593246049226-ded77bf90326?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000006',
    is_available: true,
  },
  {
    name: 'Doble + Papas + Bebida',
    description: '-20%',
    price: 12900,
    image_url: 'https://images.unsplash.com/photo-1593246049226-ded77bf90326?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000006',
    is_available: true,
  },
  {
    name: 'Papas Chegusan',
    description: 'Clásica',
    price: 3200,
    image_url: 'https://images.unsplash.com/photo-1639744091981-2f826321fae6?fm=jpg&q=60&w=700&auto=format&fit=crop',
    category_id: 'a0000000-0000-4000-8000-000000000007',
    is_available: true,
  },
  {
    name: 'Papas cheddar y bacon',
    description: 'Top',
    price: 3800,
    image_url: 'https://images.unsplash.com/photo-1771818708792-d671ae9b4b46?fm=jpg&q=60&w=700&auto=format&fit=crop',
    category_id: 'a0000000-0000-4000-8000-000000000007',
    is_available: true,
  },
  {
    name: 'Coca-Cola 500ml',
    description: 'Bien fría',
    price: 1800,
    image_url: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000004',
    is_available: true,
  },
  {
    name: 'Limonada casera',
    description: 'Casera',
    price: 2200,
    image_url: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=700&q=80',
    category_id: 'a0000000-0000-4000-8000-000000000004',
    is_available: true,
  },
  {
    name: 'Brownie con helado',
    description: 'Postre',
    price: 3500,
    image_url: 'https://images.unsplash.com/photo-1636405189565-4cbc66136815?fm=jpg&q=60&w=700&auto=format&fit=crop',
    category_id: 'a0000000-0000-4000-8000-000000000005',
    is_available: true,
  },
  {
    name: 'Flan casero',
    description: 'Casero',
    price: 2900,
    image_url: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?fm=jpg&q=60&w=700&auto=format&fit=crop',
    category_id: 'a0000000-0000-4000-8000-000000000005',
    is_available: true,
  },
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // Papas & Sides - idempotente + backfill image_url
    const catExists = await queryInterface.sequelize.query(
      `SELECT id, image_url FROM categories WHERE id = '${extraCategory.id}'`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    if (catExists.length === 0) {
      await queryInterface.bulkInsert('categories', [{ ...extraCategory, created_at: now, updated_at: now }], {});
    } else if (!catExists[0].image_url && extraCategory.image_url) {
      await queryInterface.sequelize.query(
        `UPDATE categories SET image_url = :image_url, updated_at = NOW() WHERE id = :id`,
        { replacements: { image_url: extraCategory.image_url, id: extraCategory.id } },
      );
    }

    // Productos - idempotente por nombre + category_id
    for (const p of catalogoProducts) {
      const existing = await queryInterface.sequelize.query(
        `SELECT id FROM products WHERE name = :name AND category_id = :category_id`,
        {
          type: queryInterface.sequelize.QueryTypes.SELECT,
          replacements: { name: p.name, category_id: p.category_id },
        },
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert(
          'products',
          [
            {
              id: require('crypto').randomUUID(),
              category_id: p.category_id,
              name: p.name,
              description: p.description,
              price: p.price,
              image_url: p.image_url,
              is_available: p.is_available,
              created_at: now,
              updated_at: now,
            },
          ],
          {},
        );
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('products', { name: catalogoProducts.map((p) => p.name) }, {});
    await queryInterface.bulkDelete('categories', { id: extraCategory.id }, {});
  },
};
