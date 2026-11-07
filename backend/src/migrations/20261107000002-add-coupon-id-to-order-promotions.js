'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('order_promotions', 'coupon_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: 'coupons',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
    await queryInterface.addIndex('order_promotions', ['coupon_id']);
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('order_promotions', ['coupon_id']);
    await queryInterface.removeColumn('order_promotions', 'coupon_id');
  },
};

