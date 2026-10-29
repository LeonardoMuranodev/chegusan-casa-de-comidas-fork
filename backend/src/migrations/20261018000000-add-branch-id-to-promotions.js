'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Promoción global (branch_id NULL) o asignada a una única sucursal.
    await queryInterface.addColumn('promotions', 'branch_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addIndex('promotions', ['branch_id'], {
      name: 'promotions_branch_id_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('promotions', 'promotions_branch_id_idx');
    await queryInterface.removeColumn('promotions', 'branch_id');
  },
};
