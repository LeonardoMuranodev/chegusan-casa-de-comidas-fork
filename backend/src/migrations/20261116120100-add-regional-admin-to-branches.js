'use strict';

const INDEX_NAME = 'branches_regional_admin_id_unique';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('branches');
    if (!columns.regional_admin_id) {
      await queryInterface.addColumn('branches', 'regional_admin_id', {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'usuarios', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      });
    }

    const indexes = await queryInterface.showIndex('branches');
    if (!indexes.some((index) => index.name === INDEX_NAME)) {
      await queryInterface.addIndex('branches', ['regional_admin_id'], {
        name: INDEX_NAME,
        unique: true,
      });
    }

    await queryInterface.sequelize.query(
      `UPDATE branches AS b
          SET regional_admin_id = assignment.user_id
         FROM (
           SELECT DISTINCT ON (u.branch_id)
                  u.branch_id,
                  u.id AS user_id
             FROM usuarios AS u
             JOIN roles AS r ON r.id = u.role_id
            WHERE r.name = 'administrador regional'
              AND u.deleted_at IS NULL
              AND u.is_active = TRUE
             ORDER BY u.branch_id, u."createdAt" ASC, u.id ASC

         ) AS assignment
        WHERE b.id = assignment.branch_id
          AND b.regional_admin_id IS NULL`,
    );
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('branches');
    if (!columns.regional_admin_id) return;

    const indexes = await queryInterface.showIndex('branches');
    if (indexes.some((index) => index.name === INDEX_NAME)) {
      await queryInterface.removeIndex('branches', INDEX_NAME);
    }
    await queryInterface.removeColumn('branches', 'regional_admin_id');
  },
};
