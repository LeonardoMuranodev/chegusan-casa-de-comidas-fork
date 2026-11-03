'use strict';

/**
 * Promociones demo. Los nombres de `products` deben coincidir exactamente con
 * los productos de `demoMenu.js`; si un producto no existe, la promo se crea
 * igual pero sin ese vínculo.
 */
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
    products: ['Coca-Cola 500 ml', 'Limonada casera'],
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
    products: ['Combo Barrio', 'Combo Doble Chegusan'],
  },
];

module.exports = { PROMOTIONS };
