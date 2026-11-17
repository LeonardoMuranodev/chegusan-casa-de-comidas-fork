'use strict';

const INDEX_NAME = 'claims_branch_id_idx';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('claims', 'branch_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addIndex('claims', ['branch_id'], {
      name: INDEX_NAME,
    });

    await queryInterface.sequelize.query(
      `UPDATE claims AS c
          SET branch_id = o.branch_id
         FROM orders AS o
        WHERE c.branch_id IS NULL
          AND c.order_number IS NOT NULL
          AND c.order_number = o.id::text`,
    );

    await queryInterface.sequelize.query(
      `UPDATE claims AS c
          SET branch_id = u.branch_id
         FROM usuarios AS u
        WHERE c.branch_id IS NULL
          AND c.user_id = u.id
          AND u.branch_id IS NOT NULL`,
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('claims', INDEX_NAME);
    await queryInterface.removeColumn('claims', 'branch_id');
  },
};
