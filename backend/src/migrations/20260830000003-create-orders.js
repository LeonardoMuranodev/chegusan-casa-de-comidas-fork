'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('orders', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      // TODO(Rodri): cambiar a allowNull:false y añadir FK references cuando Dev 1 cree users/branches/addresses
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      branch_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      address_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      current_status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: 'Pendiente',
      },
      creation_date: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      payment_method: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      total: {
        type: Sequelize.DECIMAL(10, 2),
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

    await queryInterface.addIndex('orders', ['user_id']);
    await queryInterface.addIndex('orders', ['current_status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('orders');
  },
};
