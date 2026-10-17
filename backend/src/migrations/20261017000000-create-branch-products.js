'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('branch_products', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      branch_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'branches', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      stock: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      min_stock_alert: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 5,
      },
      is_available: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    // Índice único: un producto solo puede aparecer una vez por sucursal
    await queryInterface.addIndex('branch_products', ['branch_id', 'product_id'], {
      unique: true,
      name: 'branch_products_branch_id_product_id_unique',
    });

    // Índices para consultas frecuentes
    await queryInterface.addIndex('branch_products', ['branch_id'], {
      name: 'branch_products_branch_id_idx',
    });
    await queryInterface.addIndex('branch_products', ['product_id'], {
      name: 'branch_products_product_id_idx',
    });
    await queryInterface.addIndex('branch_products', ['stock'], {
      name: 'branch_products_stock_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('branch_products');
  },
};
