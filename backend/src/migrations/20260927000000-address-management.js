'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Create Addresses Table
      await queryInterface.createTable('addresses', {
        id: {
          allowNull: false,
          primaryKey: true,
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4
        },
        user_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'usuarios',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        street: {
          type: Sequelize.STRING(150),
          allowNull: false
        },
        number: {
          type: Sequelize.STRING(20),
          allowNull: false
        },
        apartment: {
          type: Sequelize.STRING(50),
          allowNull: true
        },
        city: {
          type: Sequelize.STRING(100),
          allowNull: false
        },
        postal_code: {
          type: Sequelize.STRING(20),
          allowNull: false
        },
        instructions: {
          type: Sequelize.STRING(255),
          allowNull: true
        },
        is_main: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: false
        },
        createdAt: {
          allowNull: false,
          type: Sequelize.DATE
        },
        updatedAt: {
          allowNull: false,
          type: Sequelize.DATE
        }
      }, { transaction });

      // Add index to user_id
      await queryInterface.addIndex('addresses', ['user_id'], { transaction });

      // 2. Modify Users table (Remove address)
      await queryInterface.removeColumn('usuarios', 'address', { transaction });

      // 3. Modify Branches table (Remove address_text, add street, number, city)
      await queryInterface.addColumn('branches', 'street', {
        type: Sequelize.STRING(150),
        allowNull: false,
        defaultValue: '' // temporary default to allow adding column to existing rows
      }, { transaction });
      
      await queryInterface.addColumn('branches', 'number', {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: ''
      }, { transaction });

      await queryInterface.addColumn('branches', 'city', {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: ''
      }, { transaction });

      // For existing rows in branches, we could try to split address_text but it's complex in SQL.
      // We will let the seeder or manual update fix the branch data.
      await queryInterface.removeColumn('branches', 'address_text', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // Revert Branches
      await queryInterface.addColumn('branches', 'address_text', {
        type: Sequelize.STRING(255),
        allowNull: false,
        defaultValue: ''
      }, { transaction });
      
      await queryInterface.removeColumn('branches', 'street', { transaction });
      await queryInterface.removeColumn('branches', 'number', { transaction });
      await queryInterface.removeColumn('branches', 'city', { transaction });

      // Revert Users
      await queryInterface.addColumn('usuarios', 'address', {
        type: Sequelize.STRING(255),
        allowNull: true
      }, { transaction });

      // Revert Addresses
      await queryInterface.dropTable('addresses', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
