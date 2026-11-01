'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('system_settings', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        defaultValue: 1,
        allowNull: false,
      },
      delivery_base_cost: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 1500.00,
      },
      free_delivery_threshold: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 25000.00,
      },
      min_order_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 5000.00,
      },
      max_order_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 150000.00,
      },
      max_items_per_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 25,
      },
      max_coverage_km: {
        type: Sequelize.DECIMAL(6, 2),
        allowNull: false,
        defaultValue: 10.00,
      },
      base_prep_time_minutes: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 25,
      },
      store_paused: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      store_paused_message: {
        type: Sequelize.STRING(255),
        allowNull: false,
        defaultValue: 'En este momento no estamos tomando pedidos.',
      },
      promotion_strategy: {
        type: Sequelize.STRING(30),
        allowNull: false,
        defaultValue: 'BEST_BENEFIT',
      },
      max_order_discount_percent: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 50,
      },
      birthday_discount_enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      birthday_discount_type: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'percentage',
      },
      birthday_discount_value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 20.00,
      },
      birthday_validity_days: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 3,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    // Insertar registro singleton inicial
    await queryInterface.bulkInsert('system_settings', [{
      id: 1,
      delivery_base_cost: 1500.00,
      free_delivery_threshold: 25000.00,
      min_order_amount: 5000.00,
      max_order_amount: 150000.00,
      max_items_per_order: 25,
      max_coverage_km: 10.00,
      base_prep_time_minutes: 25,
      store_paused: false,
      store_paused_message: 'En este momento no estamos tomando pedidos.',
      promotion_strategy: 'BEST_BENEFIT',
      max_order_discount_percent: 50,
      birthday_discount_enabled: true,
      birthday_discount_type: 'percentage',
      birthday_discount_value: 20.00,
      birthday_validity_days: 3,
      created_at: new Date(),
      updated_at: new Date(),
    }]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('system_settings');
  },
};
