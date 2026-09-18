'use strict';
const crypto = require('crypto');

const PROMOTIONS = [
  {
    name: '2x1 en Doble Chegusan',
    type: 'two_for_one',
    description: 'Llevás dos Doble Chegusan y pagás uno.',
    discount_percent: null,
    valid_days: [2, 4],
    start_time: '19:00',
    end_time: '23:00',
    is_active: true,
    products: ['Doble Chegusan'],
  },
  {
    name: 'Happy Hour Bebidas',
    type: 'happy_hour',
    description: 'Bebidas en promoción de lunes a viernes.',
    discount_percent: null,
    valid_days: [1, 2, 3, 4, 5],
    start_time: '18:00',
    end_time: '20:00',
    is_active: true,
    products: ['Coca-Cola 500ml', 'Limonada casera'],
  },
  {
    name: 'Combo Barrio',
    type: 'off_15',
    description: '15% OFF en los combos del barrio.',
    discount_percent: 15,
    valid_days: [1, 2, 3, 4, 5],
    start_time: '12:00',
    end_time: '22:00',
    is_active: false,
    products: ['Combo Barrio', 'Doble + Papas + Bebida'],
  },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const promo of PROMOTIONS) {
      const existing = await queryInterface.sequelize.query(
        'SELECT id FROM promotions WHERE name = :name',
        {
          type: queryInterface.sequelize.QueryTypes.SELECT,
          replacements: { name: promo.name },
        },
      );
      if (existing.length > 0) continue;

      const promotionId = crypto.randomUUID();
      await queryInterface.bulkInsert(
        'promotions',
        [
          {
            id: promotionId,
            name: promo.name,
            type: promo.type,
            description: promo.description,
            discount_percent: promo.discount_percent,
            valid_days: promo.valid_days,
            start_time: promo.start_time,
            end_time: promo.end_time,
            is_active: promo.is_active,
            created_at: now,
            updated_at: now,
          },
        ],
        {},
      );

      for (const productName of promo.products) {
        const product = await queryInterface.sequelize.query(
          'SELECT id FROM products WHERE name = :name',
          {
            type: queryInterface.sequelize.QueryTypes.SELECT,
            replacements: { name: productName },
          },
        );
        if (product.length === 0) continue;

        await queryInterface.sequelize.query(
          `INSERT INTO promotion_products (id, promotion_id, product_id, created_at, updated_at)
           VALUES (:id, :promotion_id, :product_id, NOW(), NOW())
           ON CONFLICT (promotion_id, product_id) DO NOTHING`,
          {
            replacements: {
              id: crypto.randomUUID(),
              promotion_id: promotionId,
              product_id: product[0].id,
            },
          },
        );
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('promotions', { name: PROMOTIONS.map((p) => p.name) }, {});
  },
};