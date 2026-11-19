'use strict';
const crypto = require('crypto');

const REGIONAL_ADMIN_ROLE = 'administrador regional';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const existing = await queryInterface.sequelize.query(
      'SELECT id FROM roles WHERE name = :name',
      {
        type: queryInterface.sequelize.QueryTypes.SELECT,
        replacements: { name: REGIONAL_ADMIN_ROLE },
      },
    );

    if (existing.length === 0) {
      await queryInterface.bulkInsert(
        'roles',
        [
          {
            id: crypto.randomUUID(),
            name: REGIONAL_ADMIN_ROLE,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        {},
      );
    }
  },

  async down(queryInterface) {
    const assigned = await queryInterface.sequelize.query(
      `SELECT u.id
         FROM usuarios AS u
         JOIN roles AS r ON r.id = u.role_id
        WHERE r.name = :role
        LIMIT 1`,
      {
        type: queryInterface.sequelize.QueryTypes.SELECT,
        replacements: { role: REGIONAL_ADMIN_ROLE },
      },
    );

    if (assigned.length === 0) {
      await queryInterface.bulkDelete(
        'roles',
        { name: REGIONAL_ADMIN_ROLE },
        {},
      );
    }
  },
};
