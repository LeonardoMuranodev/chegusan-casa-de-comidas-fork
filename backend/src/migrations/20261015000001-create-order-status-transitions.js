'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('order_status_transitions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      from_status_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'order_statuses',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      to_status_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'order_statuses',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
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

    await queryInterface.addIndex('order_status_transitions', ['from_status_id']);
    await queryInterface.addIndex('order_status_transitions', ['to_status_id']);
    await queryInterface.addConstraint('order_status_transitions', {
      fields: ['from_status_id', 'to_status_id'],
      type: 'unique',
      name: 'order_status_transitions_from_to_unique',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('order_status_transitions');
  },
};
