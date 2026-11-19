'use strict';

const INDEX_NAME = 'notifications_branch_id_idx';
const UUID_PATTERN =
  '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('notifications', 'branch_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addIndex('notifications', ['branch_id'], {
      name: INDEX_NAME,
    });

    await queryInterface.sequelize.query(
      `UPDATE notifications
          SET branch_id = CASE
            WHEN (metadata->>'branchId') ~* '${UUID_PATTERN}'
              THEN (metadata->>'branchId')::uuid
            ELSE NULL
          END
        WHERE branch_id IS NULL
          AND metadata IS NOT NULL
          AND metadata ? 'branchId'`,
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('notifications', INDEX_NAME);
    await queryInterface.removeColumn('notifications', 'branch_id');
  },
};
