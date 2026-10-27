'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const exists = await queryInterface.tableExists('order_promotions');
    if (exists) return;

    await queryInterface.createTable('order_promotions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'orders',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      promotion_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'promotions',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      promotion_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      promotion_type: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      discount_percent: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      discount_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      source: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      units: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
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

    await queryInterface.addIndex('order_promotions', ['order_id']);
    await queryInterface.addIndex('order_promotions', ['promotion_id']);
  },

  async down(queryInterface) {
    const exists = await queryInterface.tableExists('order_promotions');
    if (exists) {
      await queryInterface.dropTable('order_promotions');
    }
  },
};
