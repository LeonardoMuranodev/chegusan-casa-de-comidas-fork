'use strict';

const HURLINGHAM_BRANCH_ID = '64e820d1-dd72-4c8c-870c-93b5ac22d0b6';
const PALERMO_BRANCH_ID = 'a0000000-0000-4000-8000-000000000102';
const JUAN_ID = '581a7188-1843-4c54-91d8-473c9c2b7e5f';
const LEONARDO_ID = 'd199a7cd-6b21-4a91-a7f6-5169d3a5bc1d';
const INDEX_NAME = 'usuarios_regional_branch_unique';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const [roles] = await queryInterface.sequelize.query(
      `SELECT id FROM roles WHERE name = 'administrador regional' LIMIT 1`,
    );
    const role = roles[0];
    if (!role) return;

    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        `UPDATE branches
            SET regional_admin_id = :juanId
          WHERE id = :hurlinghamId
            AND regional_admin_id IS DISTINCT FROM :juanId
            AND EXISTS (
              SELECT 1
                FROM usuarios
               WHERE id = :juanId
                 AND role_id = :roleId
                 AND branch_id = :hurlinghamId
                 AND deleted_at IS NULL
            )`,
        {
          replacements: {
            juanId: JUAN_ID,
            hurlinghamId: HURLINGHAM_BRANCH_ID,
            roleId: role.id,
          },
          transaction,
        },
      );

      await queryInterface.sequelize.query(
        `UPDATE usuarios
            SET branch_id = :palermoId
          WHERE id = :leonardoId
            AND role_id = :roleId
            AND branch_id = :hurlinghamId
            AND deleted_at IS NULL
            AND EXISTS (
              SELECT 1
                FROM branches
               WHERE id = :palermoId
                 AND regional_admin_id IS NULL
            )`,
        {
          replacements: {
            palermoId: PALERMO_BRANCH_ID,
            leonardoId: LEONARDO_ID,
            hurlinghamId: HURLINGHAM_BRANCH_ID,
            roleId: role.id,
          },
          transaction,
        },
      );

      await queryInterface.sequelize.query(
        `UPDATE branches
            SET regional_admin_id = :leonardoId
          WHERE id = :palermoId
            AND regional_admin_id IS NULL
            AND EXISTS (
              SELECT 1
                FROM usuarios
               WHERE id = :leonardoId
                 AND role_id = :roleId
                 AND branch_id = :palermoId
                 AND deleted_at IS NULL
            )`,
        {
          replacements: {
            leonardoId: LEONARDO_ID,
            palermoId: PALERMO_BRANCH_ID,
            roleId: role.id,
          },
          transaction,
        },
      );

      const [indexes] = await queryInterface.sequelize.query(
        `SELECT 1
           FROM pg_indexes
          WHERE schemaname = current_schema()
            AND indexname = :indexName`,
        { replacements: { indexName: INDEX_NAME }, transaction },
      );

      if (!indexes.length) {
        await queryInterface.sequelize.query(
          `CREATE UNIQUE INDEX "${INDEX_NAME}"
              ON usuarios (branch_id)
           WHERE role_id = :roleId
             AND deleted_at IS NULL
             AND is_active = TRUE`,
          { replacements: { roleId: role.id }, transaction },
        );
      }
    });
  },

  async down() {},
};
