'use strict';

const MORON_BRANCH_ID = '9d1fdc38-cb1c-4055-856b-950a9e08fe8a';
const PALERMO_BRANCH_ID = 'a0000000-0000-4000-8000-000000000102';
const LEONARDO_ID = 'd199a7cd-6b21-4a91-a7f6-5169d3a5bc1d';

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
        `UPDATE usuarios
            SET branch_id = :palermoId
          WHERE id = :leonardoId
            AND role_id = :roleId
            AND branch_id = :moronId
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
            moronId: MORON_BRANCH_ID,
            roleId: role.id,
          },
          transaction,
        },
      );

      await queryInterface.sequelize.query(
        `UPDATE branches
            SET regional_admin_id = NULL
          WHERE id = :moronId
            AND regional_admin_id = :leonardoId`,
        {
          replacements: {
            moronId: MORON_BRANCH_ID,
            leonardoId: LEONARDO_ID,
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
    });
  },

  async down() {},
};
